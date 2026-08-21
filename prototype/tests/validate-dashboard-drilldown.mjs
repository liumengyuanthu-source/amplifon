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
  await cdp.screenshot(path.join(screenshots, 'dashboard-hq-default-1440x900.png'));
  const initial = await dashboardState(cdp);
  check(
    JSON.stringify(initial) === JSON.stringify({ view: 'hq', scope: 'hq', node: 'CN', level: 'HQ', path: 'CN', records: '1', rows: 1, count: '1', purchase: '0' }),
    `HQ default must render one scoped DemoStore record and a derived funnel (got ${JSON.stringify(initial)})`,
  );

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
  await cdp.screenshot(path.join(screenshots, 'dashboard-hq-city-1440x900.png'));

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const sibling = await cdp.evaluate(`(() => ({ children: window.AmplifonOps.getAllowedChildren('CN'), result: window.AmplifonOps.drillTo('SOUTH') }))()`);
  const emptyScope = await dashboardState(cdp);
  check(sibling.children.includes('SOUTH') && sibling.result?.ok === true, `HQ must expose the no-record sibling fixture as a direct child (got ${JSON.stringify(sibling)})`);
  check(
    JSON.stringify(emptyScope) === JSON.stringify({ view: 'hq', scope: 'hq', node: 'SOUTH', level: 'REGION_GROUP', path: 'CN/SOUTH', records: '0', rows: 0, count: '0', purchase: '0' }),
    `no-record sibling scope must render zero count, empty evidence, and zero funnel instead of global data (got ${JSON.stringify(emptyScope)})`,
  );

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  await cdp.screenshot(path.join(screenshots, 'dashboard-store-1440x900-default.png'));
  const storeDefault = await dashboardState(cdp);
  check(
    JSON.stringify(storeDefault) === JSON.stringify({ view: 'store', scope: 'store', node: 'STORE-XUHUI-001', level: 'STORE', path: 'STORE-XUHUI-001', records: '1', rows: 1, count: '1', purchase: '0' }),
    `store default must expose only its authorized store and its scoped default record (got ${JSON.stringify(storeDefault)})`,
  );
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

  await cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    store.advance('SHARED'); store.advance('VIEWED'); store.advance('AUTHORIZED'); store.advance('BOUND');
    store.advance('ARRIVED'); store.advance('TESTED'); store.advance('PURCHASED'); store.issueReferralReward(500);
  })()`);
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await cdp.click('[data-org-node="EAST"]');
  const postR4Hq = await dashboardState(cdp);
  check(postR4Hq?.records === '1' && postR4Hq?.rows === 1 && postR4Hq?.purchase === '1', `HQ descendant scope must derive post-R4 record and purchase funnel from DemoStore (got ${JSON.stringify(postR4Hq)})`);
  const referralScope = await cdp.evaluate(`window.AmplifonDemoStore.getState().referral.storeId`);
  check(referralScope === 'STORE-XUHUI-001', `DemoStore referral must persist explicit store scope (got ${JSON.stringify(referralScope)})`);
  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const postR4Store = await dashboardState(cdp);
  check(postR4Store?.records === '1' && postR4Store?.rows === 1 && postR4Store?.purchase === '1', `authorized store must retain post-R4 scoped evidence after reload (got ${JSON.stringify(postR4Store)})`);
  await cdp.screenshot(path.join(screenshots, 'dashboard-store-1440x900-post-r4-persistence.png'));
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Dashboard drilldown violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS HQ/store desktop scope roots and no store-to-HQ promotion path');
console.log('PASS direct-child drilldown, CITY → REGION breadcrumb click, and return to CITY');
console.log('PASS scoped DemoStore record, KPI, funnel, and empty sibling behavior');
console.log('PASS reset-default and post-R4 persistence screenshots are separately captured');
