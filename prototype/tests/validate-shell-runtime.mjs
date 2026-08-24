import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, unlink, writeFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { discoverChromeExecutable } from './chrome-discovery.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestProbeFile = path.join(root, 'screens', '.manifest-kind-probe.html');

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function connectToChrome() {
  const chromeBinary = await discoverChromeExecutable();
  const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-shell-runtime-'));
  const port = await freePort();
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
    `--remote-debugging-port=${port}`,
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDirectory}`,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let chromeError = '';
  chrome.stderr.setEncoding('utf8');
  chrome.stderr.on('data', (chunk) => { chromeError += chunk; });

  let pageTarget;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      pageTarget = targets.find((target) => target.type === 'page');
      if (pageTarget?.webSocketDebuggerUrl) break;
    } catch {
      /* Chrome is still starting. */
    }
    await wait(100);
  }

  if (!pageTarget?.webSocketDebuggerUrl) {
    chrome.kill('SIGTERM');
    await rm(profileDirectory, { recursive: true, force: true });
    throw new Error(`Chrome debugger unavailable${chromeError ? `: ${chromeError.trim().split('\n').at(-1)}` : ''}`);
  }

  const socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  let messageId = 0;
  const pending = new Map();
  const eventWaiters = new Map();

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(`${message.error.code}: ${message.error.message}`));
      else resolve(message.result);
      return;
    }

    const waiters = eventWaiters.get(message.method) ?? [];
    eventWaiters.delete(message.method);
    waiters.forEach((resolve) => resolve(message.params));
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++messageId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });

  const nextEvent = (method) => new Promise((resolve) => {
    eventWaiters.set(method, [...(eventWaiters.get(method) ?? []), resolve]);
  });

  async function close() {
    socket.close();
    chrome.kill('SIGTERM');
    await wait(300);
    if (chrome.exitCode === null) chrome.kill('SIGKILL');
    await rm(profileDirectory, { recursive: true, force: true });
  }

  return { chromeBinary, send, nextEvent, close };
}

async function navigate(cdp, file, metrics, touch = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', metrics);
  await cdp.send('Emulation.setTouchEmulationEnabled', touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  const loaded = cdp.nextEvent('Page.loadEventFired');
  const url = pathToFileURL(path.join(root, 'screens', file)).href;
  await cdp.send('Page.navigate', { url });
  await Promise.race([loaded, wait(10000).then(() => { throw new Error(`${file} load timeout`); })]);
  await cdp.send('Runtime.evaluate', {
    expression: 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    awaitPromise: true,
  });
}

async function evaluate(cdp, expression) {
  const { result } = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.subtype === 'error') throw new Error(result.description);
  return result.value;
}

async function mouseDrag(cdp, start, end) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: start.x, y: start.y, button: 'none' });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: start.x, y: start.y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: start.x, y: start.y - 4, button: 'left', buttons: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: end.x, y: end.y, button: 'left', buttons: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: end.x, y: end.y, button: 'left', buttons: 0, clickCount: 1 });
  await wait(80);
}

async function mouseClick(cdp, point) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y, button: 'none' });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', buttons: 0, clickCount: 1 });
  await wait(80);
}

async function touchDrag(cdp, start, end) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ id: 1, x: start.x, y: start.y, radiusX: 2, radiusY: 2, force: 1 }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ id: 1, x: end.x, y: end.y, radiusX: 2, radiusY: 2, force: 1 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(180);
}

const desktopMetrics = {
  width: 1024,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
  screenWidth: 1024,
  screenHeight: 900,
};
const mobileMetrics = {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
  screenWidth: 390,
  screenHeight: 844,
};
const mobileWideMetrics = {
  width: 430,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
  screenWidth: 430,
  screenHeight: 844,
};

await writeFile(manifestProbeFile, `<!doctype html><html><body><div class="app-shell" data-app-shell><div class="app-header"></div><main class="app-scroll">PC-kind probe</main><div class="app-footer"></div></div><script>window.AMPLIFON_PAGE_MANIFEST=[{file:'.manifest-kind-probe.html',kind:'pc'}]</script><script src="../shared/prototype-shell.js"></script></body></html>`);
const cdp = await connectToChrome();
try {
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  await navigate(cdp, '.manifest-kind-probe.html', desktopMetrics, false);
  assert.deepEqual(await evaluate(cdp, `(() => ({
    stage: document.querySelector('.app-shell').classList.contains('is-desktop-stage'),
    runtimeBound: document.querySelector('.app-shell').hasAttribute('data-shell-runtime-bound'),
    supportInjected: Boolean(document.querySelector('[data-support-button],[data-support-dialog]')),
  }))()`), {
    stage: false,
    runtimeBound: false,
    supportInjected: false,
  }, 'manifest kind=pc must prevent mobile shell runtime and desktop-stage activation');

  await navigate(cdp, 'home.html', desktopMetrics, false);
  assert.equal(await evaluate(cdp, "document.documentElement.dataset.shellReady === 'true'"), true, 'shell ready marker');
  assert.equal(await evaluate(cdp, "getComputedStyle(document.querySelector('.app-header')).position"), 'relative', 'header occupies grid row');
  assert.equal(await evaluate(cdp, "document.querySelectorAll('.app-footer [data-tab-target]').length"), 5, 'five shared tabs');
  assert.equal(await evaluate(cdp, "document.documentElement.dataset.currentTab"), 'home.html', 'top-level page should expose the current tab target');
  const setup = await evaluate(cdp, `(() => {
    const shell = document.querySelector('.app-shell');
    const scroll = document.querySelector('.app-scroll');
    if (!shell || !scroll) throw new Error('missing shell or app-scroll');
    const probe = document.createElement('div');
    probe.dataset.clickProbe = '';
    probe.style.cssText = 'height:1400px; min-height:1400px; background:transparent;';
    probe.addEventListener('click', () => { window.__dragProbeClicks = (window.__dragProbeClicks || 0) + 1; });
    scroll.appendChild(probe);
    scroll.scrollTop = 0;
    const shellRect = shell.getBoundingClientRect();
    const scrollRect = scroll.getBoundingClientRect();
    const headerRect = document.querySelector('.app-header').getBoundingClientRect();
    const footerRect = document.querySelector('.app-footer').getBoundingClientRect();
    const tabbar = document.querySelector('.app-footer .tabbar');
    const tabbarRect = tabbar?.getBoundingClientRect();
    return {
      geometry: {
        width: Math.round(shellRect.width),
        height: Math.round(shellRect.height),
        headerFixed: Math.abs(headerRect.top - shellRect.top) <= 2,
        footerFixed: Math.abs(shellRect.bottom - footerRect.bottom) <= 2,
      },
      footerChrome: tabbarRect ? {
        selector: '.app-footer .tabbar',
        width: Math.round(tabbarRect.width),
        footerWidth: Math.round(footerRect.width),
        shellWidth: Math.round(shellRect.width),
        leftDelta: Math.round((tabbarRect.left - shellRect.left) * 10) / 10,
        rightDelta: Math.round((shellRect.right - tabbarRect.right) * 10) / 10,
        bottomDelta: Math.round((shellRect.bottom - tabbarRect.bottom) * 10) / 10,
        footerLeftDelta: Math.round((tabbarRect.left - footerRect.left) * 10) / 10,
        footerRightDelta: Math.round((footerRect.right - tabbarRect.right) * 10) / 10,
        footerBottomDelta: Math.round((footerRect.bottom - tabbarRect.bottom) * 10) / 10,
        containedByShell: tabbarRect.left >= shellRect.left - 0.5
          && tabbarRect.right <= shellRect.right + 0.5
          && tabbarRect.bottom <= shellRect.bottom + 0.5,
        alignedToFooter: Math.abs(tabbarRect.left - footerRect.left) <= 0.5
          && Math.abs(tabbarRect.right - footerRect.right) <= 0.5
          && Math.abs(tabbarRect.bottom - footerRect.bottom) <= 0.5,
      } : null,
      stage: shell.classList.contains('is-desktop-stage'),
      dragState: window.AmplifonShell?.dragState,
      scrollTabIndex: scroll.getAttribute('tabindex'),
      start: (() => {
        const x = Math.round(scrollRect.left + scrollRect.width / 2);
        const candidates = [180,220,260,300,340,380].map((offset) => Math.round(scrollRect.bottom - offset));
        const y = candidates.find((candidate) => {
          const target = document.elementFromPoint(x, candidate);
          return target && scroll.contains(target) && !target.closest('a,button,input,select,textarea,[role="button"],[contenteditable]');
        }) || Math.round(scrollRect.top + 40);
        return { x, y };
      })(),
      end: null,
    };
  })()`);
  setup.end = { x: setup.start.x, y: Math.max(setup.start.y - 350, 40) };
  assert.deepEqual(setup.geometry, { width: 390, height: 844, headerFixed: true, footerFixed: true });
  assert.ok(setup.footerChrome, 'home.html should render a real tabbar inside app-footer');
  assert.equal(setup.footerChrome.containedByShell, true, `desktop tabbar should be inside the 390px shell: ${JSON.stringify(setup.footerChrome)}`);
  assert.equal(setup.footerChrome.alignedToFooter, true, `desktop tabbar should align to app-footer: ${JSON.stringify(setup.footerChrome)}`);
  assert.equal(setup.footerChrome.width, setup.footerChrome.footerWidth, `desktop tabbar width should match app-footer: ${JSON.stringify(setup.footerChrome)}`);
  assert.equal(setup.stage, true, 'desktop viewport should enable .is-desktop-stage on the shell');
  assert.deepEqual(setup.dragState, { active: false, startY: 0, startScrollTop: 0, moved: false });
  assert.equal(setup.scrollTabIndex, '0', '.app-scroll should be keyboard focusable');

  const before = await evaluate(cdp, "document.querySelector('.app-scroll').scrollTop");
  await mouseDrag(cdp, setup.start, setup.end);
  const afterDrag = await evaluate(cdp, `(() => {
    const shell = document.querySelector('.app-shell');
    const scroll = document.querySelector('.app-scroll');
    const headerRect = document.querySelector('.app-header').getBoundingClientRect();
    const footerRect = document.querySelector('.app-footer').getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    return {
      scrollTop: scroll.scrollTop,
      clickProbeCount: window.__dragProbeClicks || 0,
      draggingClass: shell.classList.contains('is-dragging'),
      dragState: window.AmplifonShell.dragState,
      headerFixed: Math.abs(headerRect.top - shellRect.top) <= 2,
      footerFixed: Math.abs(shellRect.bottom - footerRect.bottom) <= 2,
    };
  })()`);
  assert.ok(afterDrag.scrollTop > before + 200, `desktop pointer drag should scroll app-scroll, before=${before} after=${afterDrag.scrollTop}`);
  assert.equal(afterDrag.clickProbeCount, 0, 'drag should suppress the synthetic click that follows a moved pointer');
  assert.equal(afterDrag.draggingClass, false, 'pointerup should clear .is-dragging');
  assert.deepEqual(afterDrag.dragState, { active: false, startY: 0, startScrollTop: 0, moved: false });
  assert.equal(afterDrag.headerFixed, true, 'drag should not move the app header');
  assert.equal(afterDrag.footerFixed, true, 'drag should not move the app footer');

  const keyboard = await evaluate(cdp, `(() => {
    const scroll = document.querySelector('.app-scroll');
    scroll.focus();
    scroll.scrollTop = 0;
    return {
      focused: document.activeElement === scroll,
      clientHeight: scroll.clientHeight,
    };
  })()`);
  assert.equal(keyboard.focused, true, '.app-scroll should accept keyboard focus');
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34, nativeVirtualKeyCode: 34 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34, nativeVirtualKeyCode: 34 });
  await wait(60);
  const pageDownTop = await evaluate(cdp, "document.querySelector('.app-scroll').scrollTop");
  assert.ok(pageDownTop >= Math.floor(keyboard.clientHeight * 0.7), `PageDown should scroll most of the visible region, got ${pageDownTop}`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Home', code: 'Home', windowsVirtualKeyCode: 36, nativeVirtualKeyCode: 36 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Home', code: 'Home', windowsVirtualKeyCode: 36, nativeVirtualKeyCode: 36 });
  await wait(60);
  assert.equal(await evaluate(cdp, "document.querySelector('.app-scroll').scrollTop"), 0, 'Home should return app-scroll to the top');

  const wheelBefore = await evaluate(cdp, "document.querySelector('.app-scroll').scrollTop = 0");
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseWheel',
    x: setup.start.x,
    y: setup.start.y,
    deltaX: 0,
    deltaY: 360,
  });
  await wait(120);
  const wheelAfter = await evaluate(cdp, "document.querySelector('.app-scroll').scrollTop");
  assert.ok(wheelAfter > wheelBefore + 100, `wheel/trackpad input should retain native scrolling, before=${wheelBefore} after=${wheelAfter}`);

  const supportPoint = await evaluate(cdp, `(() => {
    const button = document.querySelector('[data-support-button]');
    button.focus();
    const rect = button.getBoundingClientRect();
    return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
  })()`);
  await mouseClick(cdp, supportPoint);
  assert.equal(
    await evaluate(cdp, "!document.querySelector('[data-support-dialog]').hidden"),
    true,
    'support button should remain clickable after drag binding',
  );
  await navigate(cdp, 'home.html', mobileMetrics, true);
  const mobileSetup = await evaluate(cdp, `(() => {
    const shell = document.querySelector('.app-shell');
    const scroll = document.querySelector('.app-scroll');
    const spacer = document.createElement('div');
    spacer.style.cssText = 'height:1400px; min-height:1400px;';
    scroll.appendChild(spacer);
    scroll.scrollTop = 0;
    const shellRect = shell.getBoundingClientRect();
    const scrollRect = scroll.getBoundingClientRect();
    return {
      stage: shell.classList.contains('is-desktop-stage'),
      geometry: { width: Math.round(shellRect.width), height: Math.round(shellRect.height) },
      start: { x: Math.round(scrollRect.left + scrollRect.width / 2), y: Math.round(scrollRect.bottom - 100) },
      end: { x: Math.round(scrollRect.left + scrollRect.width / 2), y: Math.round(scrollRect.bottom - 410) },
      dragState: window.AmplifonShell?.dragState,
      documentScroll: {
        height: document.scrollingElement.scrollHeight,
        clientHeight: document.scrollingElement.clientHeight,
      },
    };
  })()`);
  assert.equal(mobileSetup.stage, false, '390px mobile viewport should not enable desktop stage');
  assert.deepEqual(mobileSetup.geometry, { width: 390, height: 844 }, 'mobile shell should fill the native viewport');
  assert.deepEqual(mobileSetup.dragState, { active: false, startY: 0, startScrollTop: 0, moved: false });
  assert.deepEqual(mobileSetup.documentScroll, { height: 844, clientHeight: 844 }, 'ready mobile shell should prevent document-level scrolling');
  await touchDrag(cdp, mobileSetup.start, mobileSetup.end);
  const mobileScrollTop = await evaluate(cdp, "document.querySelector('.app-scroll').scrollTop");
  assert.ok(mobileScrollTop > 120, `mobile touch gesture should use native scrolling, got ${mobileScrollTop}`);

  await navigate(cdp, 'r1.html', mobileMetrics, true);
  assert.deepEqual(await evaluate(cdp, `(() => {
    const root = document.scrollingElement;
    const scroll = document.querySelector('.app-scroll');
    const titles = document.querySelectorAll('.app-header .ptitle,[data-shell-title]');
    return {
      documentScroll: { height: root.scrollHeight, clientHeight: root.clientHeight },
      scrollable: scroll.scrollHeight > scroll.clientHeight,
      titleCount: titles.length,
      legacyTitleInScroll: Boolean(scroll.querySelector('.ptitle')),
    };
  })()`), {
    documentScroll: { height: 844, clientHeight: 844 },
    scrollable: false,
    titleCount: 1,
    legacyTitleInScroll: false,
  }, 'reference-fit R1 should stay document-locked, fit one app-scroll viewport, and retain one header title');

  await navigate(cdp, 'code.html', mobileMetrics, true);
  assert.deepEqual(await evaluate(cdp, `(() => ({
    headerTitles: document.querySelectorAll('.app-header .ft,[data-shell-title]').length,
    legacyTitleInScroll: Boolean(document.querySelector('.app-scroll .ft')),
  }))()`), { headerTitles: 1, legacyTitleInScroll: false }, 'ft page should move its existing title into the shared header once');

  await navigate(cdp, 'hearing-test.html', mobileMetrics, true);
  assert.deepEqual(await evaluate(cdp, `(() => {
    const tabbar = document.querySelector('.app-footer .tabbar');
    const tabs = Array.from(tabbar.querySelectorAll('[data-tab-target]'));
    const widths = tabs.map((node) => Math.round(node.getBoundingClientRect().width));
    const tabStyle = getComputedStyle(tabs[0]);
    return {
      generated: tabbar.dataset.shellGenerated === 'true',
      headerTitles: document.querySelectorAll('.app-header h1,[data-shell-title]').length,
      legacyTitleInScroll: Boolean(document.querySelector('.app-scroll h1')),
      tabCount: tabs.length,
      labels: tabs.map((node) => node.querySelector('[data-tab-label]')?.textContent.trim()),
      inlineSvgIcons: tabs.filter((node) => node.querySelector('svg[data-tab-icon][aria-hidden="true"]')).length,
      textGlyphIcons: tabs.filter((node) => node.querySelector('[data-tab-icon]')?.textContent.trim()).length,
      equalWidth: widths.every((width) => Math.abs(width - widths[0]) <= 1),
      direction: tabStyle.flexDirection,
      aligned: tabStyle.alignItems,
    };
  })()`), {
    generated: true,
    headerTitles: 1,
    legacyTitleInScroll: false,
    tabCount: 5,
    labels: ['首页', '服务', '会员码', '权益', '我的'],
    inlineSvgIcons: 5,
    textGlyphIcons: 0,
    equalWidth: true,
    direction: 'column',
    aligned: 'center',
  }, 'generated navigation should use five inline SVG icons and exact labels without text-glyph fallbacks');

  await navigate(cdp, 'home.html', mobileWideMetrics, true);
  const mobileWide = await evaluate(cdp, `(() => {
    const shell = document.querySelector('.app-shell');
    const tabbar = document.querySelector('.app-footer .tabbar');
    const shellRect = shell.getBoundingClientRect();
    const tabbarRect = tabbar.getBoundingClientRect();
    return {
      stage: shell.classList.contains('is-desktop-stage'),
      shell: { width: Math.round(shellRect.width), height: Math.round(shellRect.height) },
      tabbar: { width: Math.round(tabbarRect.width), bottomDelta: Math.round((shellRect.bottom - tabbarRect.bottom) * 10) / 10 },
    };
  })()`);
  assert.deepEqual(mobileWide, {
    stage: false,
    shell: { width: 430, height: 844 },
    tabbar: { width: 430, bottomDelta: 0 },
  }, `430px mobile mode should remain native: ${JSON.stringify(mobileWide)}`);

  assert.deepEqual(await evaluate(cdp, `(() => {
    const button = document.querySelector('[data-support-button]');
    button.focus();
    button.click();
    const dialog = document.querySelector('[data-support-dialog]');
    const openedOnClose = document.activeElement.matches('[data-support-close]');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
    const wrappedBackward = document.activeElement.matches('[data-support-action="stores"]');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    const wrappedForward = document.activeElement.matches('[data-support-close]');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return {
      openedOnClose,
      wrappedBackward,
      wrappedForward,
      hidden: dialog.hidden,
      restored: document.activeElement === button,
    };
  })()`), {
    openedOnClose: true,
    wrappedBackward: true,
    wrappedForward: true,
    hidden: true,
    restored: true,
  }, 'support dialog should trap focus and restore the invoker when closed');

  console.log('PASS shell runtime browser=system Chrome');
  console.log('PASS desktop frame 390x844 and contained tabbar/footer chrome');
  console.log('PASS pointer drag, click suppression, keyboard, and wheel contracts');
  console.log('PASS support dialog focus trap/invoker restore and manifest kind gating');
  console.log('PASS mobile 390/430 native mode without desktop stage');
} finally {
  await cdp.close();
  await unlink(manifestProbeFile).catch(() => {});
}
