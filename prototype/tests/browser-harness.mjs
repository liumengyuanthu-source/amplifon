import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverChromeExecutable } from './chrome-discovery.mjs';

export const MOBILE_390 = { width: 390, height: 844, mobile: true };
export const MOBILE_430 = { width: 430, height: 932, mobile: true };
export const DESKTOP_1440 = { width: 1440, height: 900, mobile: false };

export function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function readDevToolsPort(profileDirectory, chrome, chromeError) {
  const portFile = path.join(profileDirectory, 'DevToolsActivePort');
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (chrome.exitCode !== null) break;
    try {
      const [port] = (await readFile(portFile, 'utf8')).trim().split('\n');
      if (/^\d+$/.test(port)) return Number(port);
    } catch {
      /* Chrome has not written DevToolsActivePort yet. */
    }
    await wait(100);
  }
  throw new Error(`Chrome debugger unavailable${chromeError.value ? `: ${chromeError.value.trim().split('\n').at(-1)}` : ''}`);
}

export async function launchBrowser(root) {
  const chromeBinary = await discoverChromeExecutable();
  const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-task7-cdp-'));
  const chromeError = { value: '' };
  const chrome = spawn(chromeBinary, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-sync',
    '--metrics-recording-only',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDirectory}`,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  chrome.stderr.setEncoding('utf8');
  chrome.stderr.on('data', (chunk) => { chromeError.value += chunk; });

  let socket;
  try {
    const port = await readDevToolsPort(profileDirectory, chrome, chromeError);
    let pageTarget;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/json/list`);
        const targets = await response.json();
        pageTarget = targets.find((target) => target.type === 'page');
        if (pageTarget?.webSocketDebuggerUrl) break;
      } catch {
        /* The debugger endpoint is still starting. */
      }
      await wait(100);
    }
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error('Chrome page target unavailable');

    socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
  } catch (error) {
    chrome.kill('SIGTERM');
    await rm(profileDirectory, { recursive: true, force: true });
    throw error;
  }

  let messageId = 0;
  const pending = new Map();
  const listeners = new Map();

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${message.error.code}: ${message.error.message}`));
      else entry.resolve(message.result);
      return;
    }
    for (const listener of listeners.get(message.method) ?? []) listener(message.params);
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++messageId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });

  function on(method, listener) {
    listeners.set(method, [...(listeners.get(method) ?? []), listener]);
    return () => listeners.set(method, (listeners.get(method) ?? []).filter((item) => item !== listener));
  }

  function nextEvent(method, timeout = 10000) {
    return new Promise((resolve, reject) => {
      let remove;
      const timer = setTimeout(() => {
        remove?.();
        reject(new Error(`${method} timeout after ${timeout}ms`));
      }, timeout);
      remove = on(method, (params) => {
        clearTimeout(timer);
        remove();
        resolve(params);
      });
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.setLifecycleEventsEnabled', { enabled: true });
  on('Page.javascriptDialogOpening', () => {
    send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  });

  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    if (result.subtype === 'error') throw new Error(result.description);
    return result.value;
  }

  async function settled() {
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  }

  async function setViewport(viewport) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: viewport.width,
      height: viewport.height,
      screenWidth: viewport.width,
      screenHeight: viewport.height,
      deviceScaleFactor: 1,
      mobile: viewport.mobile,
    });
    await send('Emulation.setTouchEmulationEnabled', viewport.mobile
      ? { enabled: true, maxTouchPoints: 5 }
      : { enabled: false });
  }

  async function applyFontScale(fontScale) {
    await evaluate(`(() => {
      const factor = ${JSON.stringify(fontScale)};
      document.documentElement.dataset.testFontScale = String(factor);
      const textNodes = Array.from(document.querySelectorAll('body, body *'))
        .filter((node) => node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE'
          && (!(node instanceof SVGElement) || node.matches('text,tspan')))
        .map((node) => ({ node, size: Number.parseFloat(getComputedStyle(node).fontSize) }));
      for (const { node, size } of textNodes) {
        if (factor !== 1 && Number.isFinite(size) && size > 0) {
          node.style.setProperty('font-size', (size * factor) + 'px', 'important');
        }
      }
    })()`);
    await settled();
  }

  async function stabilize({ resetScroll = false } = {}) {
    await evaluate(`(async () => {
      let style = document.querySelector('[data-capture-stability-style]');
      if (!style) {
        style = document.createElement('style');
        style.setAttribute('data-capture-stability-style', '');
        style.textContent = 'html{opacity:1!important;transition:none!important}*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}';
        document.head.appendChild(style);
      }
      if (${JSON.stringify(resetScroll)}) {
        scrollTo(0, 0);
        const scroller = document.querySelector('.app-scroll');
        if (scroller) scroller.scrollTop = 0;
      }
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all(Array.from(document.images).map((image) => image.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            image.addEventListener('load', resolve, { once: true });
            image.addEventListener('error', resolve, { once: true });
          })));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      document.documentElement.dataset.captureStable = 'true';
    })()`);
    await waitFor(
      "document.documentElement.dataset.captureStable === 'true' && Number.parseFloat(getComputedStyle(document.documentElement).opacity) >= .999",
      'deterministic page stability',
    );
    await wait(80);
    await settled();
  }

  async function navigate(file, viewport, { fontScale = 1 } = {}) {
    await setViewport(viewport);
    const loaded = nextEvent('Page.loadEventFired');
    const url = pathToFileURL(path.join(root, 'screens', file)).href;
    await send('Page.navigate', { url });
    await loaded;
    await settled();
    await applyFontScale(fontScale);
    await stabilize({ resetScroll: true });
  }

  async function waitFor(expression, description, timeout = 8000) {
    const started = Date.now();
    let lastValue;
    while (Date.now() - started < timeout) {
      lastValue = await evaluate(expression);
      if (lastValue) return lastValue;
      await wait(80);
    }
    throw new Error(`${description} timeout; last value: ${JSON.stringify(lastValue)}`);
  }

  async function click(selector) {
    const point = await evaluate(`(() => {
      const node = document.querySelector(${JSON.stringify(selector)});
      if (!node) throw new Error('missing selector: ' + ${JSON.stringify(selector)});
      node.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || rect.width <= 0 || rect.height <= 0) {
        throw new Error('selector is not visible: ' + ${JSON.stringify(selector)});
      }
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })()`);
    await wait(60);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y, button: 'none' });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1, clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', buttons: 0, clickCount: 1 });
    await wait(100);
  }

  async function clickAndWaitForFile(selector, file) {
    await click(selector);
    await waitFor(
      `location.pathname.split('/').pop() === ${JSON.stringify(file)}`,
      `${selector} -> ${file}`,
    );
    await settled();
  }

  async function screenshot(destination) {
    await stabilize({ resetScroll: true });
    const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    await writeFile(destination, Buffer.from(data, 'base64'));
  }

  async function close() {
    socket.close();
    chrome.kill('SIGTERM');
    await wait(300);
    if (chrome.exitCode === null) chrome.kill('SIGKILL');
    await rm(profileDirectory, { recursive: true, force: true });
  }

  return {
    chromeBinary,
    send,
    evaluate,
    navigate,
    waitFor,
    click,
    clickAndWaitForFile,
    stabilize,
    screenshot,
    close,
  };
}
