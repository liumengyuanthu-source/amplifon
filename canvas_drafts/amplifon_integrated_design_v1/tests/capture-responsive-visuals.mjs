import { spawn } from 'node:child_process';
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const failEnvironment = (error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`FAIL responsive visual environment: ${message}`);
  process.exit(1);
};
process.on('uncaughtException', failEnvironment);
process.on('unhandledRejection', failEnvironment);

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const chromeCandidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
let chromeBinary = '';
for (const candidate of chromeCandidates) {
  try { await access(candidate, constants.X_OK); chromeBinary = candidate; break; } catch { /* try next */ }
}
if (!chromeBinary) {
  console.log('SKIP responsive visual capture: local Chrome/Chromium unavailable');
  process.exit(0);
}

const cases = [
  ['home', 'mp-home-01.html'],
  ['benefits', 'mp-benefits-01.html'],
  ['referral3', 'mp-referral-03.html'],
  ['dashboard', 'pc-dashboard-01.html'],
];
const viewport = { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 };
const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-responsive-cdp-'));

const getFreePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.unref();
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});
const port = await getFreePort();
const chrome = spawn(chromeBinary, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
  '--disable-sync', '--metrics-recording-only', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profileDirectory}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeError = '';
chrome.stderr.setEncoding('utf8');
chrome.stderr.on('data', (chunk) => { chromeError += chunk; });

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
let pageTarget;
for (let attempt = 0; attempt < 80; attempt += 1) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await response.json();
    pageTarget = targets.find((target) => target.type === 'page');
    if (pageTarget?.webSocketDebuggerUrl) break;
  } catch { /* Chrome is still starting. */ }
  await wait(100);
}
if (!pageTarget?.webSocketDebuggerUrl) {
  chrome.kill('SIGTERM');
  await rm(profileDirectory, { recursive: true, force: true });
  console.error(`FAIL responsive visual capture: Chrome debugger unavailable${chromeError ? `: ${chromeError.trim().split('\n').at(-1)}` : ''}`);
  process.exit(1);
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

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', viewport);
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

const failures = [];
for (const [name, filename] of cases) {
  for (const scale of ['default', 'font125']) {
    const loaded = nextEvent('Page.loadEventFired');
    const url = pathToFileURL(path.join(canvasDirectory, 'pages', filename)).href;
    await send('Page.navigate', { url });
    await Promise.race([loaded, wait(10000).then(() => { throw new Error(`${name}/${scale} load timeout`); })]);
    if (scale === 'font125') {
      await send('Runtime.evaluate', { expression: "document.documentElement.classList.add('font-scale-125'); document.body.classList.add('font-scale-125');", returnByValue: true });
    }
    await send('Runtime.evaluate', {
      expression: `(() => {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        const device = document.querySelector('.page-device');
        if (device) device.scrollTo(0, 0);
      })()`,
      returnByValue: true,
    });
    await send('Runtime.evaluate', { expression: 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))', awaitPromise: true });
    const { result } = await send('Runtime.evaluate', {
      expression: `(() => {
        const viewportWidth = document.documentElement.clientWidth;
        const all = [...document.querySelectorAll('body *')];
        const offenders = all.map((element) => ({ element, rect: element.getBoundingClientRect() }))
          .filter(({ element, rect }) => {
            const style = getComputedStyle(element);
            if (style.position === 'fixed' && rect.width === 0) return false;
            return rect.right > viewportWidth + 0.5 || rect.left < -0.5;
          })
          .slice(0, 12)
          .map(({ element, rect }) => ({
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className.slice(0, 100) : '',
            left: Math.round(rect.left * 10) / 10,
            right: Math.round(rect.right * 10) / 10,
            width: Math.round(rect.width * 10) / 10,
          }));
        const isConsumerPage = document.querySelector('main')?.dataset.shellNavigation === 'care-four-tabs';
        const isVisible = (element) => {
          if (!element) return false;
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
            && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < viewportWidth;
        };
        const visibleMemberCodes = [...document.querySelectorAll('[data-member-code-entry]')].filter(isVisible);
        const visibleBackControls = [...document.querySelectorAll('.page-lab__back')].filter(isVisible);
        const memberCode = visibleMemberCodes[0];
        const memberRect = memberCode?.getBoundingClientRect();
        const actionOverlaps = memberRect ? [...document.querySelectorAll('main a, main button')]
          .filter((element) => element !== memberCode && !element.closest('.care-tabs') && !element.disabled)
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return false;
            return rect.left < memberRect.right && rect.right > memberRect.left && rect.top < memberRect.bottom && rect.bottom > memberRect.top;
          })
          .map((element) => ({
            tag: element.tagName.toLowerCase(),
            action: element.dataset.action || '',
            text: element.textContent.trim().slice(0, 60),
          })) : [];
        return {
          innerWidth,
          viewportWidth,
          bodyScrollWidth: document.body.scrollWidth,
          rootScrollWidth: document.documentElement.scrollWidth,
          overflow: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) > viewportWidth,
          offenders,
          actionOverlaps,
          isConsumerPage,
          visibleMemberCodeCount: visibleMemberCodes.length,
          visibleBackControlCount: visibleBackControls.length,
          scrollY,
          deviceScrollTop: document.querySelector('.page-device')?.scrollTop ?? 0,
        };
      })()`,
      returnByValue: true,
    });
    const metrics = result.value;
    const screenshot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const suffix = scale === 'default' ? '' : '-font125';
    const screenshotPath = path.join(canvasDirectory, 'artifacts', `visual-390x844-${name}${suffix}.png`);
    await writeFile(screenshotPath, Buffer.from(screenshot.data, 'base64'));
    const consumerChromeVisible = !metrics.isConsumerPage || (metrics.visibleMemberCodeCount === 1 && metrics.visibleBackControlCount === 1);
    const atCaptureOrigin = metrics.scrollY === 0 && metrics.deviceScrollTop === 0;
    const pass = metrics.innerWidth === 390 && metrics.viewportWidth === 390 && !metrics.overflow && metrics.offenders.length === 0 && metrics.actionOverlaps.length === 0 && consumerChromeVisible && atCaptureOrigin;
    console.log(`${pass ? 'PASS' : 'FAIL'} ${name}/${scale} viewport=${metrics.viewportWidth} scroll=${Math.max(metrics.bodyScrollWidth, metrics.rootScrollWidth)} scrollY=${metrics.scrollY} deviceScrollTop=${metrics.deviceScrollTop} offenders=${metrics.offenders.length} actionOverlaps=${metrics.actionOverlaps.length} memberCodes=${metrics.visibleMemberCodeCount} backControls=${metrics.visibleBackControlCount}`);
    if (!pass) failures.push(`${name}/${scale}: ${JSON.stringify(metrics)}`);
  }
}

socket.close();
chrome.kill('SIGTERM');
await wait(300);
if (chrome.exitCode === null) chrome.kill('SIGKILL');
await rm(profileDirectory, { recursive: true, force: true });

if (failures.length) {
  console.error(`FAIL responsive visual Gate (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('PASS 390x844 default + font-scale-125 visual overflow Gate for 4 key pages');
}
