import { access, mkdtemp, rm, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const opsPath = path.join(canvasDirectory, 'ops-shell.js');
const dashboardPath = path.join(canvasDirectory, 'pages', 'pc-dashboard-01.html');
const traceabilityPath = path.join(canvasDirectory, 'traceability-data.js');
const chromeCandidates = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const fieldNames = ['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking'];
const attr = (html, name) => html.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1] ?? '';

const [opsSource, dashboardSource, traceabilitySource] = await Promise.all([readFile(opsPath, 'utf8'), readFile(dashboardPath, 'utf8'), readFile(traceabilityPath, 'utf8')]);
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(traceabilitySource, sandbox, { filename: traceabilityPath });
vm.runInContext(opsSource, sandbox, { filename: opsPath });
expect(JSON.stringify(sandbox.window.AMPLIFON_OPS_SHELL?.dashboardViewContract?.scopes) === JSON.stringify(['HQ', 'STORE']), 'ops shell must expose HQ/STORE dashboard scopes');
expect(JSON.stringify(sandbox.window.AMPLIFON_OPS_SHELL?.dashboardViewContract?.levels) === JSON.stringify(['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE']), 'ops shell must expose ordered dashboard hierarchy levels');
expect(JSON.stringify(sandbox.window.AMPLIFON_OPS_SHELL?.dashboardViewContract?.defaultAllowedScopes) === JSON.stringify(['HQ', 'STORE']), 'ops shell must expose explicit local allowedScopes defaults');
for (const action of ['select-hq', 'select-store', 'drill-down', 'breadcrumb-up', 'reset-context']) {
  expect(new RegExp(`data-dashboard-action=["']${action}["']`).test(dashboardSource), `dashboard must expose ${action}`);
}
expect(!/data-dashboard-action=["']select-store-leaf["']/.test(dashboardSource), 'dashboard must not expose select-store-leaf');
expect(/data-dashboard-module="hierarchy-table"[\s\S]*?data-dashboard-action="drill-down"/.test(dashboardSource), 'hierarchy table must expose a dashboard drill-down action');

let chromeBinary = '';
for (const candidate of chromeCandidates) {
  try { await access(candidate, constants.X_OK); chromeBinary = candidate; break; } catch { /* try next */ }
}
if (!chromeBinary) {
  console.log('SKIP dashboard runtime validation: local Chrome/Chromium binary unavailable');
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
  process.exit();
}

async function dump(actions, options = {}) {
  const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-dashboard-runtime-'));
  const url = pathToFileURL(dashboardPath);
  url.searchParams.set('selftest', '1');
  url.searchParams.set('dashboard-actions', actions.join(','));
  if (options.hierarchyDrill) url.searchParams.set('hierarchy-drill', '1');
  if (options.hierarchyDrillTarget) url.searchParams.set('hierarchy-drill-target', options.hierarchyDrillTarget);
  if (options.allowedScopes) url.searchParams.set('allowed-scopes', options.allowedScopes.join(','));
  try {
    return await new Promise((resolve, reject) => {
      // Chrome 151 on macOS reserves 143px of the requested outer height in
      // headless dump-dom mode. The DOM self-test below remains authoritative:
      // it must report an exact 1440x900 CSS viewport or this validator fails.
      const child = spawn(chromeBinary, ['--headless', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--disable-background-networking', '--disable-component-update', '--disable-default-apps', '--disable-sync', '--metrics-recording-only', '--force-device-scale-factor=1', '--window-size=1440,1043', `--user-data-dir=${profileDirectory}`, '--dump-dom', url.href], { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = ''; let stderr = ''; let complete = false;
      const timeout = setTimeout(() => child.kill('SIGKILL'), 15000);
      child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk) => { stdout += chunk; if (!complete && stdout.includes('</html>')) { complete = true; child.kill('SIGTERM'); } });
      child.stderr.on('data', (chunk) => { stderr += chunk; });
      child.on('error', reject);
      child.on('close', (code) => { clearTimeout(timeout); complete ? resolve(stdout) : reject(new Error(`Chrome exited ${code ?? 'without code'}: ${stderr.trim()}`)); });
    });
  } finally { await rm(profileDirectory, { recursive: true, force: true }); }
}

const dashboard = sandbox.window.AMPLIFON_TRACEABILITY?.screens?.find((screen) => screen.screenId === 'PC-DASHBOARD-01');
const states = new Map((dashboard?.states ?? []).map((state) => [state.stateId, state]));
const textFor = (html, selectorAttribute, value) => html.match(new RegExp(`<[^>]+\\b${selectorAttribute}="${value}"[^>]*>([\\s\\S]*?)<\\/[^>]+>`, 'i'))?.[1]?.replace(/<[^>]+>/g, '').trim() ?? '';
const childLevels = (html) => [...html.matchAll(/<tr\b(?=[^>]*data-dashboard-child-row)(?=[^>]*data-hierarchy-level="([^"]+)")[^>]*>/gi)].map((match) => match[1]);
const enabledDrills = (html) => [...html.matchAll(/<button\b(?=[^>]*data-dashboard-action="drill-down")[^>]*>/gi)]
  .map((match) => match[0])
  .filter((tag) => !/\bdisabled(?:="")?\b/i.test(tag) && !/\baria-disabled="true"/i.test(tag));
let exact1440Evidence = '';

function validateEvidence(html, stateId) {
  expect(attr(html, 'data-dashboard-state-id') === stateId, `dashboard must bind canonical state ${stateId}`);
  const canonical = states.get(stateId);
  for (const field of fieldNames) {
    const value = textFor(html, 'data-dashboard-evidence', field);
    expect(value === canonical?.[field], `state evidence ${field} must equal canonical ${stateId}.${field}`);
  }
}

try {
  const initial = await dump([]);
  expect(attr(initial, 'data-dashboard-view') === 'HQ' && attr(initial, 'data-hierarchy-level') === 'GLOBAL', 'default authorized session must start at HQ/GLOBAL');
  expect(JSON.stringify(childLevels(initial)) === JSON.stringify(['REGION']), 'GLOBAL table must show REGION direct children only');
  validateEvidence(initial, 'HQ_VIEW');
  expect(attr(initial, 'data-selftest-viewport') === '1440x900', `runtime gate must use the exact 1440x900 viewport (found ${attr(initial, 'data-selftest-viewport') || 'missing'})`);
  expect(attr(initial, 'data-selftest-kpi-columns') === '5', `exact 1440 viewport must render five KPI columns (found ${attr(initial, 'data-selftest-kpi-columns') || 'missing'})`);
  expect(attr(initial, 'data-selftest-kpi-first-viewport') === 'true', `KPI strip must fit in the first 1440x900 viewport (geometry ${attr(initial, 'data-selftest-kpi-geometry') || 'missing'})`);
  expect(attr(initial, 'data-selftest-kpi-precedes-evidence') === 'true', `KPI strip must precede secondary state evidence (geometry ${attr(initial, 'data-selftest-kpi-geometry') || 'missing'})`);
  exact1440Evidence = `viewport=${attr(initial, 'data-selftest-viewport')} columns=${attr(initial, 'data-selftest-kpi-columns')} geometry=${attr(initial, 'data-selftest-kpi-geometry')} firstViewport=${attr(initial, 'data-selftest-kpi-first-viewport')} precedesEvidence=${attr(initial, 'data-selftest-kpi-precedes-evidence')}`;

  for (const [actions, level, child] of [
    [['drill-down'], 'REGION', 'AREA'],
    [['drill-down', 'drill-down'], 'AREA', 'CITY'],
    [['drill-down', 'drill-down', 'drill-down'], 'CITY', 'STORE'],
  ]) {
    const step = await dump(actions);
    expect(attr(step, 'data-hierarchy-level') === level, `HQ drill must reach ${level} without skipping`);
    expect(JSON.stringify(childLevels(step)) === JSON.stringify([child]), `${level} table must show ${child} direct children only`);
  }

  const hq = await dump(['select-hq', 'drill-down', 'drill-down', 'drill-down', 'drill-down']);
  expect(attr(hq, 'data-dashboard-view') === 'HQ', 'HQ selection must be visible');
  expect(attr(hq, 'data-hierarchy-level') === 'STORE', 'HQ drill must stop at STORE');
  expect(attr(hq, 'data-hierarchy-path') === 'GLOBAL/REGION/AREA/CITY/STORE', 'HQ drill must follow GLOBAL→REGION→AREA→CITY→STORE');
  expect(childLevels(hq).length === 0, 'STORE hierarchy table must expose no child rows');
  expect(enabledDrills(hq).length === 0, `STORE must expose no enabled drill affordance (found ${enabledDrills(hq).length})`);
  validateEvidence(hq, 'STORE-LEAF');

  const breadcrumb = await dump(['select-hq', 'drill-down', 'drill-down', 'breadcrumb-up']);
  expect(attr(breadcrumb, 'data-dashboard-view') === 'HQ', 'breadcrumb must retain HQ scope');
  expect(attr(breadcrumb, 'data-hierarchy-level') === 'REGION', 'breadcrumb must return exactly one level');
  expect(attr(breadcrumb, 'data-hierarchy-path') === 'GLOBAL/REGION', 'breadcrumb must retain the truncated hierarchy path');

  const store = await dump(['select-store']);
  expect(attr(store, 'data-dashboard-view') === 'STORE', 'STORE selection must be visible');
  expect(attr(store, 'data-hierarchy-level') === 'STORE', 'STORE must remain locked to the current store');
  expect(attr(store, 'data-dashboard-scope-lock') === 'true', 'STORE must expose its scope lock');
  expect(/data-dashboard-control="hierarchy-selector"[^>]*?(?:hidden|aria-hidden="true")/.test(store), 'STORE must hide hierarchy selector');
  expect(/data-dashboard-control="cross-store-selector"[^>]*?(?:hidden|aria-hidden="true")/.test(store), 'STORE must hide cross-store selector');
  expect(/data-dashboard-control="hq-summary"[^>]*?(?:hidden|aria-hidden="true")/.test(store), 'STORE must hide HQ summary');
  expect(/data-dashboard-control="unauthorized-entry"[^>]*?(?:hidden|aria-hidden="true")/.test(store), 'STORE must hide unauthorized entries');
  validateEvidence(store, 'STORE_VIEW');

  const noSkip = await dump(['select-store-leaf']);
  expect(attr(noSkip, 'data-hierarchy-level') === 'GLOBAL', 'unsupported skip-to-leaf action must not move from GLOBAL');
  expect(attr(noSkip, 'data-dashboard-rejected-actions').includes('select-store-leaf'), 'unsupported skip-to-leaf action must be recorded as rejected');

  const storeOnly = await dump(['select-hq', 'reset-context', 'drill-down'], { allowedScopes: ['STORE'] });
  expect(attr(storeOnly, 'data-dashboard-allowed-scopes') === 'STORE', 'STORE-only permission input must be explicit');
  expect(attr(storeOnly, 'data-dashboard-view') === 'STORE' && attr(storeOnly, 'data-hierarchy-level') === 'STORE', 'STORE-only session cannot reach HQ/GLOBAL');
  expect(attr(storeOnly, 'data-dashboard-rejected-actions').includes('select-hq'), 'STORE-only HQ promotion must be rejected');
  expect(/data-dashboard-action="select-hq"[^>]*?(?:hidden|aria-hidden="true")/.test(storeOnly), 'STORE-only session must hide the HQ view control');
  expect(/data-dashboard-control="cross-store-selector"[^>]*?(?:hidden|aria-hidden="true")/.test(storeOnly), 'STORE-only session must never expose cross-store selection');
  validateEvidence(storeOnly, 'STORE_VIEW');

  const reset = await dump(['select-store', 'reset-context']);
  expect(attr(reset, 'data-dashboard-view') === 'HQ' && attr(reset, 'data-hierarchy-level') === 'GLOBAL', 'reset must restore authorized HQ GLOBAL context');
  const hierarchy = await dump(['select-hq'], { hierarchyDrill: true });
  expect(attr(hierarchy, 'data-dashboard-view') === 'HQ', 'hierarchy table drill must retain HQ scope');
  expect(attr(hierarchy, 'data-hierarchy-level') === 'REGION', 'hierarchy table drill must advance from GLOBAL to REGION');
  expect(attr(hierarchy, 'data-hierarchy-path') === 'GLOBAL/REGION', 'hierarchy table drill must update the hierarchy path');
  const mismatch = await dump(['select-hq'], { hierarchyDrill: true, hierarchyDrillTarget: 'AREA' });
  expect(attr(mismatch, 'data-hierarchy-level') === 'GLOBAL', 'mismatched hierarchy table target must not change the current level');
  expect(attr(mismatch, 'data-hierarchy-path') === 'GLOBAL', 'mismatched hierarchy table target must not change the current path');
  expect(attr(mismatch, 'data-dashboard-drill-result') === 'mismatch', 'mismatched hierarchy target must expose a rejected drill result');
  expect(attr(mismatch, 'data-dashboard-drill-feedback') === 'visible', 'mismatched hierarchy target must show range feedback');
} catch (error) { failures.push(`runtime harness failed: ${error.message}`); }

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('PASS HQ/STORE views and STORE-only allowedScopes permission lock');
  console.log('PASS GLOBAL→REGION→AREA→CITY→STORE order, no-skip rejection, and direct-child rows');
  console.log('PASS breadcrumb return');
  console.log('PASS STORE lock');
  console.log('PASS STORE-LEAF no drill and no child rows');
  console.log('PASS hierarchy-table drill entry');
  console.log('PASS mismatched hierarchy target is rejected with feedback');
  console.log('PASS canonical state ID and six-field state-specific evidence');
  console.log('PASS exact 1440x900 five-KPI first-viewport gate');
  console.log(`EVIDENCE ${exact1440Evidence}`);
}
