import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screenshots = path.join(root, 'artifacts', 'screenshots');
const hierarchy = [
  ['EAST', 'REGION_GROUP'],
  ['EAST-1', 'REGION'],
  ['SHANGHAI', 'CITY'],
  ['STORE-XUHUI-001', 'STORE'],
];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

async function dashboardState(cdp) {
  return cdp.evaluate(`(() => {
    const root = document.querySelector('[data-dashboard-root]');
    return root && {
      view: root.dataset.view, scope: root.dataset.permissionScope, node: root.dataset.currentNode,
      level: root.dataset.currentLevel, path: root.dataset.scopePath, records: root.dataset.dashboardRecordCount,
      rows: document.querySelectorAll('[data-evidence-referral-id]').length,
      count: document.querySelector('[data-dashboard-kpi="record-count"]')?.textContent.trim(),
      purchase: document.querySelector('[data-dashboard-funnel-value="purchase"]')?.textContent.trim(),
    };
  })()`);
}

async function dashboardEvidenceModel(cdp) {
  return cdp.evaluate(`(() => ({
    records: Array.from(document.querySelectorAll('[data-evidence-referral-id]')).map((row) => ({
      referralId: row.dataset.evidenceReferralId,
      currentStage: row.querySelector('[data-stage]')?.textContent.trim(),
    })),
    rewardPoints: Number(document.querySelector('[data-dashboard-kpi="reward-points"]')?.textContent.trim().replace(/\\s*积分$/, '')),
    rewardStatus: document.querySelector('[data-dashboard-kpi="reward-status"]')?.textContent.trim(),
    renderedText: document.body.innerText,
  }))()`);
}

async function seedBoundReferral(cdp) {
  return cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND'].forEach((stage) => store.advance(stage));
    return store.getState().referral;
  })()`);
}

function assertBoundOnlyEvidence(model, surface) {
  assert.deepEqual(model.records.map((record) => [record.referralId, record.currentStage]), [['REF-DEMO-001', 'BOUND']], `${surface} must bind the one DemoStore referral at BOUND`);
  assert.equal(model.rewardPoints, 0, `${surface} must show zero issued referral points at BOUND`);
  assert.equal(model.rewardStatus, 'NOT_ELIGIBLE', `${surface} must retain the non-eligible reward status at BOUND`);
  assert.doesNotMatch(model.renderedText, /预约已提交|已到店|PURCHASED|ISSUED|\\+500/, `${surface} must not claim an appointment, arrival, purchase, issued reward, or +500 points`);
}

async function visibleStoreActions(cdp) {
  return cdp.evaluate(`(() => Array.from(document.querySelectorAll('a[href],button,[data-dashboard-action],[role="button"]'))
    .filter((node) => {
      const style = getComputedStyle(node); const rect = node.getBoundingClientRect();
      return !node.hidden && !node.disabled && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    })
    .map((node, index) => { node.dataset.testStoreAction = String(index); return { index, href: node.getAttribute('href') || '', action: node.dataset.dashboardAction || node.dataset.action || '', text: node.textContent.trim() }; }))()`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  await mkdir(screenshots, { recursive: true });

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await seedBoundReferral(cdp);
  await cdp.screenshot(path.join(screenshots, 'figma-dashboard-hq-1440x900-default.png'));
  const initial = await dashboardState(cdp);
  check(
    JSON.stringify(initial) === JSON.stringify({ view: 'hq', scope: 'hq', node: 'CN', level: 'HQ', path: 'CN', records: '1', rows: 1, count: '1', purchase: '0' }),
    `HQ default must render one scoped DemoStore record and a derived funnel (got ${JSON.stringify(initial)})`,
  );
  assertBoundOnlyEvidence(await dashboardEvidenceModel(cdp), 'HQ dashboard');

  for (const [nodeId, level] of hierarchy) {
    await cdp.click(`[data-org-node="${nodeId}"]`);
    const state = await dashboardState(cdp);
    check(state?.node === nodeId && state?.level === level, `visible direct-child ${nodeId} must advance to ${level}, got ${JSON.stringify(state)}`);
  }

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await cdp.click('[data-org-node="EAST"]');
  await cdp.click('[data-org-node="EAST-1"]');
  await cdp.click('[data-org-node="SHANGHAI"]');
  check((await dashboardState(cdp))?.level === 'CITY', 'HQ must reach CITY through visible direct-child controls');
  await cdp.click('[data-dashboard-breadcrumb-node="EAST-1"]');
  check((await dashboardState(cdp))?.node === 'EAST-1', 'breadcrumb click must return CITY → REGION');
  await cdp.click('[data-org-node="SHANGHAI"]');
  check((await dashboardState(cdp))?.level === 'CITY', 'direct-child control must allow REGION → CITY again after breadcrumb return');

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const sibling = await cdp.evaluate(`(() => ({ children: window.AmplifonOps.getAllowedChildren('CN'), result: window.AmplifonOps.drillTo('SOUTH') }))()`);
  const emptyScope = await dashboardState(cdp);
  check(sibling.children.includes('SOUTH') && sibling.result?.ok === true, `HQ must expose the no-record sibling fixture as a direct child (got ${JSON.stringify(sibling)})`);
  check(
    JSON.stringify(emptyScope) === JSON.stringify({ view: 'hq', scope: 'hq', node: 'SOUTH', level: 'REGION_GROUP', path: 'CN/SOUTH', records: '0', rows: 0, count: '0', purchase: '0' }),
    `no-record sibling scope must render zero count, empty evidence, and zero funnel instead of global data (got ${JSON.stringify(emptyScope)})`,
  );

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  await cdp.screenshot(path.join(screenshots, 'figma-dashboard-store-1440x900-default.png'));
  const storeDefault = await dashboardState(cdp);
  check(
    JSON.stringify(storeDefault) === JSON.stringify({ view: 'store', scope: 'store', node: 'STORE-XUHUI-001', level: 'STORE', path: 'STORE-XUHUI-001', records: '1', rows: 1, count: '1', purchase: '0' }),
    `store default must expose only its authorized store and its scoped default record (got ${JSON.stringify(storeDefault)})`,
  );
  assertBoundOnlyEvidence(await dashboardEvidenceModel(cdp), 'Store dashboard');
  const actions = await visibleStoreActions(cdp);
  check(actions.every((entry) => !/dashboard\.html|总部|select-hq|setDashboardView/i.test(`${entry.href} ${entry.action} ${entry.text}`)), `store dashboard must not render HQ href/action/promotion (got ${JSON.stringify(actions)})`);
  for (const action of actions) {
    await cdp.click(`[data-test-store-action="${action.index}"]`);
    const state = await dashboardState(cdp);
    check(
      state?.view === 'store' && state?.scope === 'store' && state?.node === 'STORE-XUHUI-001' && state?.path === 'STORE-XUHUI-001',
      `visible store action ${JSON.stringify(action)} must preserve store scope (got ${JSON.stringify(state)})`,
    );
  }

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await cdp.click('[data-org-node="EAST"]');
  const boundHq = await dashboardState(cdp);
  check(boundHq?.records === '1' && boundHq?.rows === 1 && boundHq?.purchase === '0', `HQ descendant scope must derive the BOUND DemoStore record with no purchase funnel (got ${JSON.stringify(boundHq)})`);
  assertBoundOnlyEvidence(await dashboardEvidenceModel(cdp), 'HQ descendant dashboard');
  const referralScope = await cdp.evaluate(`window.AmplifonDemoStore.getState().referral.storeId`);
  check(referralScope === 'STORE-XUHUI-001', `DemoStore referral must persist explicit store scope (got ${JSON.stringify(referralScope)})`);
  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const boundStore = await dashboardState(cdp);
  check(boundStore?.records === '1' && boundStore?.rows === 1 && boundStore?.purchase === '0', `authorized store must retain BOUND-only scoped evidence after reload (got ${JSON.stringify(boundStore)})`);
  assertBoundOnlyEvidence(await dashboardEvidenceModel(cdp), 'Store dashboard after reload');
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Dashboard drilldown violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS HQ/store desktop scope roots and no store-to-HQ promotion path');
console.log('PASS direct-child drilldown, CITY → REGION breadcrumb click, and return to CITY');
console.log('PASS scoped DemoStore record, KPI, funnel, and empty sibling behavior');
console.log('PASS BOUND-only HQ/store evidence is captured in the approved desktop screenshots');
