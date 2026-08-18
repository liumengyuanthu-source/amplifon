import { spawn } from 'node:child_process';
import { access, mkdtemp, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const failEnvironment = (error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`FAIL canvas runtime environment: ${message}`);
  process.exit(1);
};
process.on('uncaughtException', failEnvironment);
process.on('unhandledRejection', failEnvironment);

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const candidates = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
let chromeBinary = '';
for (const candidate of candidates) {
  try { await access(candidate, constants.X_OK); chromeBinary = candidate; break; } catch { /* try next */ }
}
if (!chromeBinary) failEnvironment('local Chrome/Chromium unavailable');

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer(); server.unref(); server.on('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});
const port = await freePort();
const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-canvas-runtime-'));
const chrome = spawn(chromeBinary, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--disable-background-networking',
  '--allow-file-access-from-files',
  '--disable-component-update', '--disable-default-apps', '--disable-sync', '--metrics-recording-only', '--no-first-run',
  '--no-default-browser-check', `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profileDirectory}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeError = '';
chrome.stderr.setEncoding('utf8'); chrome.stderr.on('data', (chunk) => { chromeError += chunk; });

let pageTarget;
for (let attempt = 0; attempt < 80; attempt += 1) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    pageTarget = (await response.json()).find((target) => target.type === 'page');
    if (pageTarget?.webSocketDebuggerUrl) break;
  } catch { /* Chrome is still starting. */ }
  await wait(100);
}
if (!pageTarget?.webSocketDebuggerUrl) {
  chrome.kill('SIGTERM'); await rm(profileDirectory, { recursive: true, force: true });
  failEnvironment(`Chrome debugger unavailable${chromeError ? `: ${chromeError.trim().split('\n').at(-1)}` : ''}`);
}

const socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true });
});
let messageId = 0;
const pending = new Map();
const eventWaiters = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const callbacks = pending.get(message.id); pending.delete(message.id);
    if (message.error) callbacks.reject(new Error(`${message.error.code}: ${message.error.message}`)); else callbacks.resolve(message.result);
    return;
  }
  const waiters = eventWaiters.get(message.method) ?? []; eventWaiters.delete(message.method);
  waiters.forEach((resolve) => resolve(message.params));
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++messageId; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
});
const nextEvent = (method) => new Promise((resolve) => eventWaiters.set(method, [...(eventWaiters.get(method) ?? []), resolve]));
const evaluate = async (expression, awaitPromise = false) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
};
const poll = async (expression, label, timeout = 5000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) { if (await evaluate(expression)) return; await wait(100); }
  throw new Error(`${label} timeout`);
};

const results = [];
const check = (condition, label, details = '') => {
  results.push({ pass: Boolean(condition), label, details });
  console.log(`${condition ? 'PASS' : 'FAIL'} ${label}${details ? ` — ${details}` : ''}`);
};
const setFilter = async (id, value) => evaluate(`(() => { const control = document.getElementById(${JSON.stringify(id)}); control.value = ${JSON.stringify(value)}; control.dispatchEvent(new Event('input', { bubbles: true })); return { matching: document.querySelectorAll('.screen-card:not(.is-filter-dimmed)').length, dimmed: document.querySelectorAll('.screen-card.is-filter-dimmed').length, phase2Open: document.getElementById('phase-2-group').open }; })()`);
const clearFilters = () => evaluate(`(() => { for (const control of document.querySelectorAll('.toolbar input, .toolbar select')) control.value = ''; document.getElementById('search-filter').dispatchEvent(new Event('input', { bubbles: true })); })()`);

try {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false, screenWidth: 1440, screenHeight: 1000 });
  const loaded = nextEvent('Page.loadEventFired');
  await send('Page.navigate', { url: pathToFileURL(path.join(canvasDirectory, 'index.html')).href });
  await Promise.race([loaded, wait(10000).then(() => { throw new Error('index.html load timeout'); })]);
  await poll(`document.querySelectorAll('.trace-card').length > 20`, 'canvas render');

  const baseline = await evaluate(`({ lanes: document.querySelectorAll('.lane').length, screens: document.querySelectorAll('.screen-card').length, phase2Closed: !document.getElementById('phase-2-group').open, phase2Gates: document.querySelectorAll('[data-reference-gate="future-preview"]').length, integrityStatus: document.getElementById('integrity-warning').dataset.integrityStatus || '', warningHidden: document.getElementById('integrity-warning').hidden })`);
  check(baseline.lanes === 7 && baseline.screens === 35, 'seven-lane canonical canvas renders', `${baseline.lanes} lanes / ${baseline.screens} screens`);
  check(baseline.phase2Closed && baseline.phase2Gates === 7, 'Phase 2 folded/reference gate', `closed=${baseline.phase2Closed}; gates=${baseline.phase2Gates}`);
  check(baseline.integrityStatus === 'pass' && baseline.warningHidden, 'integrity warning healthy state', `status=${baseline.integrityStatus || 'missing'}; hidden=${baseline.warningHidden}`);

  for (const [label, id, value] of [
    ['search', 'search-filter', 'MP-HOME-01'], ['Phase', 'phase-filter', 'Conditional'], ['Persona', 'persona-filter', 'PER-01'],
    ['Journey', 'journey-filter', 'J06'], ['Use Case', 'use-case-filter', 'UC-02'], ['Criteria', 'criteria-filter', 'Q-SEC-04'],
  ]) {
    await clearFilters(); const filtered = await setFilter(id, value);
    check(filtered.matching > 0 && filtered.dimmed > 0, `${label} filtering`, `matching=${filtered.matching}; dimmed=${filtered.dimmed}`);
  }
  await clearFilters();
  const phase2Filter = await setFilter('phase-filter', 'Phase 2');
  check(phase2Filter.phase2Open && phase2Filter.matching === 7, 'Phase 2 filter opens folded group', `matching=${phase2Filter.matching}; open=${phase2Filter.phase2Open}`);
  await clearFilters();

  await evaluate(`document.getElementById('zoom-in').click()`);
  const zoomed = await evaluate(`({ label: document.getElementById('zoom-reset').textContent, transform: document.getElementById('canvas-viewport').style.transform })`);
  check(zoomed.label === '110%' && zoomed.transform.includes('scale(1.1)'), 'zoom-in control', `${zoomed.label}; ${zoomed.transform}`);
  await evaluate(`document.getElementById('zoom-out').click(); document.getElementById('zoom-reset').click()`);
  const reset = await evaluate(`({ label: document.getElementById('zoom-reset').textContent, transform: document.getElementById('canvas-viewport').style.transform })`);
  check(reset.label === '100%' && reset.transform === 'translate(0px, 0px) scale(1)', 'zoom-out/reset controls', `${reset.label}; ${reset.transform}`);

  const point = await evaluate(`(() => { const workspace = document.getElementById('canvas-workspace'); const r = workspace.getBoundingClientRect(); for (let y = r.bottom - 30; y > r.top + 30; y -= 25) for (let x = r.right - 30; x > r.left + 30; x -= 25) { const e = document.elementFromPoint(x,y); if (workspace.contains(e) && !e.closest('button,input,select,a,summary,.trace-card,.panel,.inspiration-dock')) return {x,y}; } return null; })()`);
  if (point) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x - 80, y: point.y - 45, button: 'left', buttons: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x - 80, y: point.y - 45, button: 'left', clickCount: 1 });
  }
  const panned = await evaluate(`document.getElementById('canvas-viewport').style.transform`);
  check(Boolean(point) && panned !== 'translate(0px, 0px) scale(1)', 'workspace pointer pan', panned);
  await evaluate(`document.getElementById('zoom-reset').click()`);

  await evaluate(`document.querySelector('[data-action="criteria"][data-screen-id="MP-HOME-01"]').click()`);
  const criteria = await evaluate(`({ visible: !document.getElementById('criteria-panel').hidden, id: document.getElementById('criteria-panel-id').textContent, content: document.getElementById('criteria-panel-content').textContent, previewHidden: document.getElementById('page-preview').hidden })`);
  check(criteria.visible && criteria.id === 'MP-HOME-01' && criteria.content.includes('Criteria') && criteria.previewHidden, 'criteria panel opens', criteria.id);

  await evaluate(`document.querySelector('[data-action="preview"][data-screen-id="MP-HOME-01"]').click()`);
  await poll(`document.getElementById('preview-frame').classList.contains('is-ready')`, 'canonical page preview');
  const pagePreview = await evaluate(`(() => { const f=document.getElementById('preview-frame'); return {src:f.getAttribute('src'), id:f.contentDocument?.querySelector('main')?.id || ''}; })()`);
  check(pagePreview.src === 'pages/mp-home-01.html' && pagePreview.id === 'MP-HOME-01', 'local page iframe preview', `${pagePreview.src}; #${pagePreview.id}`);

  await evaluate(`document.querySelector('[data-action="source"][data-screen-id="MP-HOME-01"]').click()`);
  await poll(`document.getElementById('preview-frame').classList.contains('is-ready')`, 'source preview');
  const sourcePreview = await evaluate(`(() => { const f=document.getElementById('preview-frame'); return {src:f.getAttribute('src'), readable:Boolean(f.contentDocument?.body?.textContent.trim())}; })()`);
  check(sourcePreview.src?.includes('kimi') && sourcePreview.readable, 'local source iframe preview', sourcePreview.src);

  await clearFilters();
  await evaluate(`document.querySelector('[data-action="preview"][data-screen-id="MP-PRODUCTS-01"]').click()`);
  await poll(`document.getElementById('preview-frame').classList.contains('is-ready')`, 'delivery page preview');
  const deliveryPreview = await evaluate(`(() => { const f=document.getElementById('preview-frame'); return {src:f.getAttribute('src'), id:f.contentDocument?.body?.dataset?.screenId || ''}; })()`);
  check(deliveryPreview.src?.includes('outputs/amplifon-phase1-clickable-v1/app/pages/products.html') && deliveryPreview.id === 'MP-PRODUCTS-01', 'promoted delivery page iframe preview', `${deliveryPreview.src}; ${deliveryPreview.id}`);
  await evaluate(`document.querySelector('[data-action="source"][data-screen-id="MP-PRODUCTS-01"]').click()`);
  await poll(`document.getElementById('preview-frame').classList.contains('is-ready')`, 'recording evidence preview');
  const recordingPreview = await evaluate(`(() => { const f=document.getElementById('preview-frame'); return {src:f.getAttribute('src'), text:f.contentDocument?.body?.textContent || ''}; })()`);
  check(recordingPreview.src?.includes('recording-evidence.html') && recordingPreview.text.includes('REC-0818'), 'recording evidence reverse lookup', recordingPreview.src);

  await setFilter('phase-filter', 'Phase 2');
  await evaluate(`document.querySelector('[data-action="preview"][data-screen-id="P2-APPOINTMENT-01"]').click()`);
  await poll(`document.getElementById('preview-frame').classList.contains('is-ready')`, 'Phase 2 reference preview');
  const phase2 = await evaluate(`(() => { const b=document.querySelector('[data-action="preview"][data-screen-id="P2-APPOINTMENT-01"]'); const f=document.getElementById('preview-frame'); return {buttonGate:b.dataset.referenceGate, cardGate:b.closest('.screen-card').dataset.referenceGate, id:f.contentDocument?.querySelector('main')?.id || '', src:f.getAttribute('src')}; })()`);
  check(phase2.buttonGate === 'preview' && phase2.cardGate === 'future-preview' && phase2.id === 'P2-APPOINTMENT-01', 'Phase 2 gated local preview', `${phase2.src}; #${phase2.id}`);
} catch (error) {
  check(false, 'runtime interaction execution', error instanceof Error ? error.message : String(error));
} finally {
  socket.close(); chrome.kill('SIGTERM'); await wait(300); if (chrome.exitCode === null) chrome.kill('SIGKILL');
  await rm(profileDirectory, { recursive: true, force: true });
}

const failures = results.filter((result) => !result.pass);
if (failures.length) {
  console.error(`FAIL canvas runtime interaction Gate (${failures.length} issue${failures.length === 1 ? '' : 's'})`);
  failures.forEach((failure) => console.error(`- ${failure.label}: ${failure.details}`));
  process.exitCode = 1;
} else {
  console.log(`PASS canvas runtime interaction Gate (${results.length} checks)`);
}
