import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const canvasDir = path.resolve(testDir, '..');
const outputDir = path.resolve(canvasDir, '../../outputs/amplifon-phase1-clickable-v1');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const readable = async (filePath) => access(filePath).then(() => true).catch(() => false);

const traceSource = await readFile(path.join(canvasDir, 'traceability-data.js'), 'utf8');
const sandbox = { window: {}, globalThis: {} };
vm.createContext(sandbox);
vm.runInContext(traceSource, sandbox, { filename:'traceability-data.js' });
const trace = sandbox.window.AMPLIFON_TRACEABILITY;

const expectedPhase1 = [
  'MP-HOME-01','MP-SERVICE-01','MP-HEARING-TEST-01','MP-BENEFITS-01','MP-MEMBER-CODE-01',
  'MP-REFERRAL-01','MP-REFERRAL-02','MP-REFERRAL-03','MP-REFERRAL-04',
  'MP-POINTS-01','MP-MY-01','MP-PRODUCTS-01','MP-PRODUCT-DETAIL-01',
  'MP-STORES-01','MP-STORE-DETAIL-01','MP-MALL-01','MP-MALL-PRODUCT-01',
  'MP-MALL-ADDRESS-01','MP-MALL-CONFIRM-01','PC-DASHBOARD-01','PC-STORE-01',
  'PC-EXCEPTION-01','PC-ANALYTICS-01','PC-REWARDS-01','PC-MEMBERS-01',
  'PC-AMBASSADORS-01','PC-REPORTS-01','PC-RULES-01'
];
const expectedPhase2 = [
  'P2-APPOINTMENT-01','P2-APPOINTMENT-02','P2-APPOINTMENT-03','P2-APPOINTMENT-04',
  'P2-FAMILY-01','P2-FAMILY-02','P2-FAMILY-03'
];
const byId = new Map((trace?.screens || []).map((screen) => [screen.screenId, screen]));
expect(byId.size === 35, `expected 35 canonical screens, found ${byId.size}`);
for (const screenId of [...expectedPhase1, ...expectedPhase2]) expect(byId.has(screenId), `missing canonical screen ${screenId}`);
expect(expectedPhase1.every((id) => ['Phase 1','Conditional'].includes(byId.get(id)?.phase)), 'all 28 delivery screens must be Phase 1/Conditional');
expect(expectedPhase2.every((id) => byId.get(id)?.phase === 'Phase 2'), 'all seven reference screens must remain Phase 2');

for (const screenId of expectedPhase1) {
  const screen = byId.get(screenId);
  for (const field of ['personas','journeys','scenarios','useCases','criteria','states']) {
    expect(Array.isArray(screen?.[field]) && screen[field].length > 0, `${screenId} missing ${field} traceability`);
  }
  expect(Boolean(screen?.htmlPath), `${screenId} missing htmlPath`);
  if (screen?.htmlPath) expect(await readable(path.resolve(canvasDir, screen.htmlPath)), `${screenId} htmlPath is unreadable: ${screen.htmlPath}`);
}

const coveragePath = path.join(canvasDir, 'JOURNEY_SCENARIO_PAGE_COVERAGE.md');
const coverage = await readFile(coveragePath, 'utf8').catch(() => '');
expect(Boolean(coverage), 'missing JOURNEY_SCENARIO_PAGE_COVERAGE.md');
for (const id of [
  'PER-01','PER-02','PER-03','PER-04','PER-05',
  'J01','J02','J03','J04','J05','J06','J07','J08',
  'SCN-01','SCN-02','SCN-03','SCN-04','UC-01','UC-02','UC-03','UC-04','UC-05','UC-06'
]) expect(coverage.includes(id), `coverage matrix missing ${id}`);

const manifest = JSON.parse(await readFile(path.join(outputDir, 'source-manifest.json'), 'utf8'));
expect(manifest.length === 29, `expected 29 clickable views in source manifest, found ${manifest.length}`);
for (const row of manifest) expect(await readable(path.resolve(outputDir, row.targetPage)), `manifest output unreadable: ${row.targetPage}`);

const hub = await readFile(path.join(outputDir, 'app/index.html'), 'utf8');
for (const id of [...expectedPhase1.filter((id) => id !== 'PC-DASHBOARD-01'), 'PC-DASHBOARD-HQ', 'PC-DASHBOARD-STORE']) {
  expect(hub.includes(id), `delivery hub missing ${id}`);
}

const mobileFiles = {
  products:'app/pages/products.html', productDetail:'app/pages/product-detail.html',
  stores:'app/pages/stores.html', storeDetail:'app/pages/store-detail.html',
  points:'app/pages/points.html', mall:'app/pages/mall.html', confirm:'app/pages/mall-confirm.html'
};
const mobile = Object.fromEntries(await Promise.all(Object.entries(mobileFiles).map(async ([key, file]) => [key, await readFile(path.join(outputDir, file), 'utf8').catch(() => '')])));
expect(/product-detail\.html/.test(mobile.products), 'product list must link to product detail');
expect(mobile.productDetail.includes('MP-PRODUCT-DETAIL-01'), 'product detail page missing');
expect(/store-detail\.html/.test(mobile.stores), 'store list must link to store detail');
expect(mobile.storeDetail.includes('MP-STORE-DETAIL-01'), 'store detail page missing');
expect(/mall\.html/.test(mobile.points) && /去积分商城/.test(mobile.points), 'points page must guide members to the mall');
expect(/redeemPoints/.test(mobile.confirm), 'mall confirmation must execute demo points redemption');

const pcRoutes = ['analytics.html','store-workbench.html','rewards.html','members.html','ambassadors.html','reports.html','rules.html'];
const opsRuntime = await readFile(path.join(outputDir, 'app/shared/ops-runtime.js'), 'utf8');
for (const route of pcRoutes) expect(opsRuntime.includes(route), `PC navigation missing route ${route}`);
for (const file of ['rewards.html','members.html','ambassadors.html','reports.html','rules.html']) {
  expect(await readable(path.join(outputDir, 'app/pages', file)), `missing PC page ${file}`);
}

const storeSource = await readFile(path.join(outputDir, 'app/shared/demo-store.js'), 'utf8');
for (const role of ['MEMBER','INVITEE','STORE_STAFF','HQ_OPERATOR','IT_OWNER']) expect(storeSource.includes(role), `demo store missing actor role ${role}`);
for (const entity of ['products','stores','mall','organization']) expect(storeSource.includes(`${entity}:`), `demo store missing ${entity} data`);
expect(storeSource.includes('function redeemPoints'), 'demo store missing redeemPoints behavior');

const contractsSource = await readFile(path.join(outputDir, 'app/shared/contracts.js'), 'utf8');
const contractSandbox = { window:{} };
vm.createContext(contractSandbox);
vm.runInContext(contractsSource, contractSandbox, { filename:'contracts.js' });
const operationCount = Object.keys(contractSandbox.window.AmplifonContracts?.operations || {}).length;
expect(operationCount === 34, `expected 34 API operations, found ${operationCount}`);

const forbidden = [coverage, hub, opsRuntime, ...Object.values(mobile)].join('\n');
expect(!/定期推送|订阅推送|自动推送/.test(forbidden), 'Phase 1 must not expose recurring/subscription/automatic push');
expect(!/选择预约时间|确认预约|预约时段/.test(forbidden), 'Phase 1 must not introduce a new appointment booking flow');

if (failures.length) {
  console.error(`FAIL journey/scenario completeness (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('PASS 35 canonical screens; PASS 29 clickable views; PASS Persona/Journey/Scenario/Use Case coverage; PASS 34 API operations; PASS Phase boundary');
}
