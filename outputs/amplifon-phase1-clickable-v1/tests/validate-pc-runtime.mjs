import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = [
  ['dashboard', 'PC-DASHBOARD-HQ'],
  ['dashboard_store', 'PC-DASHBOARD-STORE'],
  ['store-workbench', 'PC-STORE-01'],
  ['exceptions', 'PC-EXCEPTION-01'],
  ['analytics', 'PC-ANALYTICS-01'],
  ['rewards', 'PC-REWARDS-01'],
  ['members', 'PC-MEMBERS-01'],
  ['ambassadors', 'PC-AMBASSADORS-01'],
  ['reports', 'PC-REPORTS-01'],
  ['rules', 'PC-RULES-01']
];
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
for (const [page, screenId] of pages) {
  const source = await readFile(path.join(root, `app/pages/${page}.html`), 'utf8');
  expect(source.includes(`data-screen-id="${screenId}"`), `${page} needs ${screenId}`);
  if (page === 'analytics') {
    expect(source.includes('../shared/demo-store.js'), `${page} missing demo-store.js`);
    expect(source.includes('data-funnel'), `${page} missing referral funnel`);
    expect(source.includes('data-channels'), `${page} missing share-channel statistics`);
    expect(source.includes('data-rules'), `${page} missing rule-based recommendations`);
  } else if (['dashboard','dashboard_store','store-workbench','exceptions'].includes(page)) {
    expect(source.includes('../shared/ops-delivery.css'), `${page} missing ops-delivery.css`);
    expect(source.includes('../shared/contracts.js'), `${page} missing contracts.js`);
    expect(source.includes('../shared/mock-api.js'), `${page} missing mock-api.js`);
    expect(source.includes('../shared/ops-runtime.js'), `${page} missing ops-runtime.js`);
  } else {
    expect(source.includes('../shared/ops-module.css'), `${page} missing ops-module.css`);
    expect(source.includes('../shared/ops-module.js'), `${page} missing ops-module.js`);
  }
  expect(!/定期推送|订阅推送|每月\s*1\s*日自动生成/.test(source), `${page} must not expose scheduled/recurring push`);
}

let runtimeSource = '';
try { runtimeSource = await readFile(path.join(root, 'app/shared/ops-runtime.js'), 'utf8'); } catch (error) { failures.push(`ops-runtime.js missing: ${error.message}`); }
if (runtimeSource) {
  const sandbox = { window: {}, document: { addEventListener() {} }, URLSearchParams };
  vm.createContext(sandbox);
  vm.runInContext(runtimeSource, sandbox, { filename: 'ops-runtime.js' });
  const config = sandbox.window.AmplifonOpsConfig;
  expect(Boolean(config), 'ops runtime must expose AmplifonOpsConfig');
  expect(JSON.stringify(config?.hierarchy) === JSON.stringify(['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE']), 'HQ drill hierarchy must be GLOBAL → REGION → AREA → CITY → STORE');
  expect(config?.views?.HQ?.canDrill === true, 'HQ view must allow drilldown');
  expect(config?.views?.STORE?.canDrill === false, 'Store view must be scope locked');
  for (const action of ['drill-down', 'breadcrumb-up', 'generate-report', 'export-report', 'open-exceptions', 'review-binding', 'resolve-exception']) {
    expect(config?.actions?.includes(action), `ops action missing ${action}`);
  }
  expect(config?.reportMode === 'on-demand', 'reports must be on-demand only');
}

if (failures.length) {
  console.error(`FAIL PC runtime (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`PASS ${pages.length} PC pages wired; PASS HQ/store scope; PASS hierarchy/actions; PASS no recurring push`);
}
