import { access, mkdtemp, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const chromeCandidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

let chromeBinary = '';
for (const candidate of chromeCandidates) {
  try {
    await access(candidate, constants.X_OK);
    chromeBinary = candidate;
    break;
  } catch {
    // Continue to the next known local binary.
  }
}

if (!chromeBinary) {
  console.log('SKIP page runtime validation: local Chrome/Chromium binary unavailable');
  process.exit(0);
}

const pages = [
  { screenId: 'MP-HOME-01', file: 'mp-home-01.html', queryState: 'no-record', memberCode: 'floating', phase2Preview: false },
  { screenId: 'MP-SERVICE-01', file: 'mp-service-01.html', queryState: 'stale-data', memberCode: 'floating', phase2Preview: true },
  { screenId: 'MP-BENEFITS-01', file: 'mp-benefits-01.html', queryState: 'expired', memberCode: 'floating', phase2Preview: false },
  { screenId: 'MP-MEMBER-CODE-01', file: 'mp-member-code-01.html', queryState: 'offline', memberCode: 'self-omitted', phase2Preview: false },
  { screenId: 'MP-MY-01', file: 'mp-my-01.html', queryState: 'error', memberCode: 'floating', phase2Preview: true },
];
const failures = [];
const expect = (condition, message) => {
  if (!condition) failures.push(message);
};
const attr = (html, name) => html.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1];

async function dumpPage(page, search = '') {
  const profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'amplifon-runtime-'));
  const url = pathToFileURL(path.join(canvasDirectory, 'pages', page.file));
  url.search = search;
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn(chromeBinary, [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-default-apps',
        '--disable-sync',
        '--metrics-recording-only',
        `--user-data-dir=${profileDirectory}`,
        '--dump-dom',
        url.href,
      ], { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      let domComplete = false;
      const timeout = setTimeout(() => child.kill('SIGKILL'), 15000);
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk) => {
        stdout += chunk;
        if (!domComplete && stdout.includes('</html>')) {
          domComplete = true;
          child.kill('SIGTERM');
        }
      });
      child.stderr.on('data', (chunk) => { stderr += chunk; });
      child.on('error', reject);
      child.on('close', (code) => {
        clearTimeout(timeout);
        if (domComplete) resolve(stdout);
        else reject(new Error(`Chrome exited ${code ?? 'without code'} before a complete DOM dump${stderr ? `: ${stderr.trim().split('\n').at(-1)}` : ''}`));
      });
    });
  } catch (error) {
    failures.push(`${page.screenId} Chrome dump failed: ${error.message}`);
    return '';
  } finally {
    await rm(profileDirectory, { recursive: true, force: true });
  }
}

function validateInitializedDom(page, html, expectedState, label) {
  expect(html.includes(`id="${page.screenId}"`), `${page.screenId} ${label} must retain its canonical root`);
  expect(attr(html, 'data-current-state') === expectedState, `${page.screenId} ${label} must initialize data-current-state=${expectedState}`);
  expect((html.match(/data-tab-id=/g) ?? []).length === 4, `${page.screenId} ${label} must render exactly four tabs`);
  expect(html.includes('data-state-contract-panel=""'), `${page.screenId} ${label} must render the state-contract panel`);
  expect((html.match(/data-state-contract-field=/g) ?? []).length === 6, `${page.screenId} ${label} must render all six state-contract fields`);
  expect(/role="status"/.test(html), `${page.screenId} ${label} must render the action feedback region`);

  const geometry = attr(html, 'data-navigation-geometry');
  const memberEntries = (html.match(/data-member-code-entry=/g) ?? []).length;
  if (page.memberCode === 'self-omitted') {
    expect(geometry === 'member-code-self-omitted', `${page.screenId} ${label} must record self-page member-code omission`);
    expect(memberEntries === 0, `${page.screenId} ${label} must omit the redundant floating member-code self-link`);
  } else {
    const gap = Number(attr(html, 'data-member-code-tab-gap'));
    expect(geometry === 'member-code-clear', `${page.screenId} ${label} must record clear member-code/tab geometry`);
    expect(memberEntries === 1, `${page.screenId} ${label} must retain one floating member-code action`);
    expect(Number.isFinite(gap) && gap >= 24, `${page.screenId} ${label} must keep at least 24px between member code and tabs; found ${gap}`);
  }

  if (page.phase2Preview) {
    const preview = html.match(/<aside\b[^>]*class="[^"]*phase2-preview[^"]*"[\s\S]*?<\/aside>/i)?.[0] ?? '';
    expect(/<button\b[^>]*\bdisabled(?:="")?[^>]*>/i.test(preview), `${page.screenId} ${label} Phase 2 preview button must remain disabled at runtime`);
  }
}

for (const page of pages) {
  const defaultDom = await dumpPage(page);
  validateInitializedDom(page, defaultDom, 'default', 'default');
  const queryDom = await dumpPage(page, `state=${encodeURIComponent(page.queryState)}`);
  validateInitializedDom(page, queryDom, page.queryState, `state=${page.queryState}`);
}

const selftestPage = pages[0];
const selftestDom = await dumpPage(selftestPage, 'state=stale-data&selftest=1');
validateInitializedDom(selftestPage, selftestDom, 'loading', 'selftest');
expect(attr(selftestDom, 'data-selftest-action') === 'refresh', 'selftest must exercise the visible refresh action');
expect(attr(selftestDom, 'data-selftest-feedback') === 'visible', 'selftest must make role=status feedback visible');
expect(attr(selftestDom, 'data-selftest-state-transition') === 'pass', 'selftest refresh must transition stale-data to loading');
expect(/<p\b[^>]*class="page-action-feedback"[^>]*role="status"(?![^>]*\bhidden)[^>]*>[^<]*已记录刷新动作；数据渠道与 SoT 待确认。/i.test(selftestDom), 'selftest feedback must be visible and must not claim an external CRM action');

if (failures.length) {
  console.error(`FAIL page runtime validation (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS runtime 5 default + 5 query states; PASS disabled Phase 2; PASS navigation geometry/self-omission; PASS action selftest');
}
