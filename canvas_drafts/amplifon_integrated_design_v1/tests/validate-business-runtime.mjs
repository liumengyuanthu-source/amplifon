import { access, mkdtemp, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const chromeCandidates = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
let chromeBinary = '';
for (const candidate of chromeCandidates) {
  try { await access(candidate, constants.X_OK); chromeBinary = candidate; break; } catch { /* try next */ }
}
if (!chromeBinary) { console.log('SKIP business page runtime validation: local Chrome/Chromium binary unavailable'); process.exit(0); }

const pages = [
  { screenId: 'MP-REFERRAL-01', file: 'mp-referral-01.html', shell: 'consumer', state: 'manual-fallback' },
  { screenId: 'MP-REFERRAL-02', file: 'mp-referral-02.html', shell: 'consumer', state: 'ready', action: 'copy-invite-code', finalState: 'ready' },
  { screenId: 'MP-REFERRAL-03', file: 'mp-referral-03.html', shell: 'consumer', state: 'eligible', action: 'authorize', finalState: 'checking' },
  { screenId: 'MP-REFERRAL-04', file: 'mp-referral-04.html', shell: 'consumer', state: 'returned' },
  { screenId: 'MP-POINTS-01', file: 'mp-points-01.html', shell: 'consumer', state: 'success' },
  { screenId: 'PC-DASHBOARD-01', file: 'pc-dashboard-01.html', shell: 'ops', state: 'success', action: 'export-excel', finalState: 'success' },
  { screenId: 'PC-STORE-01', file: 'pc-store-01.html', shell: 'ops', state: 'permission-denied' },
  { screenId: 'PC-EXCEPTION-01', file: 'pc-exception-01.html', shell: 'ops', state: 'manual-fallback' },
];
const permissionPages = [
  { screenId: 'MP-REFERRAL-03', file: 'mp-referral-03.html', shell: 'consumer' },
  { screenId: 'PC-DASHBOARD-01', file: 'pc-dashboard-01.html', shell: 'ops' },
  { screenId: 'PC-STORE-01', file: 'pc-store-01.html', shell: 'ops' },
  { screenId: 'PC-EXCEPTION-01', file: 'pc-exception-01.html', shell: 'ops' },
];
const stateContractFields = ['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking'];
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const attr = (html, name) => html.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1];

async function dumpPage(page, search) {
  const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-business-runtime-'));
  const url = pathToFileURL(path.join(canvasDirectory, 'pages', page.file));
  url.search = search;
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn(chromeBinary, ['--headless', '--disable-gpu', '--no-sandbox', '--disable-background-networking', '--disable-component-update', '--disable-default-apps', '--disable-sync', '--metrics-recording-only', `--user-data-dir=${profileDirectory}`, '--dump-dom', url.href], { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      let complete = false;
      const timeout = setTimeout(() => child.kill('SIGKILL'), 15000);
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk) => { stdout += chunk; if (!complete && stdout.includes('</html>')) { complete = true; child.kill('SIGTERM'); } });
      child.stderr.on('data', (chunk) => { stderr += chunk; });
      child.on('error', reject);
      child.on('close', (code) => { clearTimeout(timeout); if (complete) resolve(stdout); else reject(new Error(`Chrome exited ${code ?? 'without code'}${stderr ? `: ${stderr.trim().split('\n').at(-1)}` : ''}`)); });
    });
  } catch (error) { failures.push(`${page.screenId} Chrome dump failed: ${error.message}`); return ''; }
  finally { await rm(profileDirectory, { recursive: true, force: true }); }
}

function validateVisibleStateContract(page, html, label) {
  const panelOpen = html.match(/<section\b(?=[^>]*data-state-contract-panel="")[^>]*>/i)?.[0] ?? '';
  expect(Boolean(panelOpen), `${page.screenId} ${label} must render the state contract panel`);
  expect(!/\bhidden(?:="")?\b/i.test(panelOpen), `${page.screenId} ${label} state contract panel must be visible`);
  for (const field of stateContractFields) {
    const match = html.match(new RegExp(`<dd\\b(?=[^>]*data-state-contract-field="${field}")[^>]*>([\\s\\S]*?)<\\/dd>`, 'i'));
    const value = match?.[1]?.replace(/<[^>]+>/g, '').trim() ?? '';
    expect(value !== '', `${page.screenId} ${label} state contract field ${field} must be non-empty`);
  }
}

for (const page of pages) {
  const actionQuery = page.action ? `&selftest=1&action=${encodeURIComponent(page.action)}` : '';
  const html = await dumpPage(page, `state=${encodeURIComponent(page.state)}${actionQuery}`);
  const expectedState = page.finalState ?? page.state;
  expect(html.includes(`id="${page.screenId}"`), `${page.screenId} must retain its root at runtime`);
  expect(attr(html, 'data-current-state') === expectedState, `${page.screenId} must initialize ${expectedState}`);
  expect((html.match(/data-state-contract-field=/g) ?? []).length === 6, `${page.screenId} must render six evidence fields`);
  validateVisibleStateContract(page, html, `state=${expectedState}`);
  expect(/role="status"/.test(html), `${page.screenId} must render an action feedback region`);
  if (page.shell === 'consumer') {
    expect((html.match(/data-tab-id=/g) ?? []).length === 4, `${page.screenId} must render exactly four consumer tabs`);
    expect((html.match(/data-member-code-entry=/g) ?? []).length === 1, `${page.screenId} must render one floating member-code entry`);
    expect(!/class="ops-sidebar"/.test(html), `${page.screenId} must not render operations navigation`);
  } else {
    expect((html.match(/data-ops-nav-id=/g) ?? []).length === 3, `${page.screenId} must render three operations nav items`);
    expect(!/data-tab-id=|data-member-code-entry=/.test(html), `${page.screenId} must not render consumer tabs/member code`);
    expect(/class="[^"]*ops-evidence[^"]*"/.test(html), `${page.screenId} must render the operations evidence panel`);
  }
  if (page.action) {
    expect(attr(html, 'data-selftest-action') === page.action, `${page.screenId} must exercise ${page.action}`);
    expect(attr(html, 'data-selftest-feedback') === 'visible', `${page.screenId} ${page.action} must show feedback`);
    expect(attr(html, 'data-selftest-state-transition') === 'pass', `${page.screenId} ${page.action} must complete its expected state transition`);
  }
}


for (const page of permissionPages) {
  const html = await dumpPage(page, 'state=permission-denied');
  expect(attr(html, 'data-current-state') === 'permission-denied', `${page.screenId} permission probe must select permission-denied`);
  validateVisibleStateContract(page, html, 'state=permission-denied');
}

if (failures.length) {
  console.error(`FAIL business page runtime validation (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS runtime 8 business pages + 4 permission probes; PASS visible non-empty state contracts; PASS consumer/ops shell separation; PASS action feedback');
}
