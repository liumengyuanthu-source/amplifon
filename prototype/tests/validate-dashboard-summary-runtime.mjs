import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function seedBoundReferral(cdp) {
  await cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND'].forEach((stage) => store.advance(stage));
  })()`);
}

async function dashboardContract(cdp) {
  return cdp.evaluate(`(() => ({
    labels: Array.from(document.querySelectorAll('[data-dashboard-kpi]')).map((node) => node.closest('.ops-kpi')?.querySelector('small')?.textContent.trim()),
    values: Object.fromEntries(Array.from(document.querySelectorAll('[data-dashboard-kpi]')).map((node) => [node.dataset.dashboardKpi, node.textContent.trim()])),
    rates: Object.fromEntries(Array.from(document.querySelectorAll('[data-dashboard-rate]')).map((node) => [node.dataset.dashboardRate, node.textContent.trim()])),
    scopeTabs: Array.from(document.querySelectorAll('[data-dashboard-scope-tab]')).map((node) => node.dataset.dashboardScopeTab),
    periods: Array.from(document.querySelectorAll('[data-dashboard-period]')).map((node) => node.dataset.dashboardPeriod),
    dates: document.querySelectorAll('[data-dashboard-date]').length,
    filters: document.querySelectorAll('[data-dashboard-filter]').length,
    headings: Array.from(document.querySelectorAll('.ops-evidence-table th')).map((node) => node.textContent.trim()),
    rows: document.querySelectorAll('[data-evidence-referral-id]').length,
    text: document.querySelector('[data-dashboard-root]')?.innerText || '',
    currentNode: document.querySelector('[data-dashboard-root]')?.dataset.currentNode,
    currentLevel: document.querySelector('[data-dashboard-root]')?.dataset.currentLevel,
    period: document.querySelector('[data-dashboard-root]')?.dataset.currentPeriod,
    oldHierarchy: document.querySelectorAll('[data-org-children],[data-dashboard-breadcrumb],[data-dashboard-funnel-value]').length,
  }))()`);
}

const cdp = await launchBrowser(root);
try {
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await seedBoundReferral(cdp);

  const hq = await dashboardContract(cdp);
  assert.deepEqual(hq.labels, ['累计转介绍数', '累计转介绍预约数', '累计转介绍进店数', '累计转介绍测听数', '累计转介绍购机数']);
  assert.deepEqual(hq.values, { referral: '1', appointment: '0', arrival: '0', test: '0', purchase: '0' });
  assert.deepEqual(hq.rates, { appointment: '0%', arrival: '0%', test: '0%', purchase: '0%' });
  assert.deepEqual(hq.scopeTabs, ['HQ', 'REGION', 'CITY', 'STORE']);
  assert.deepEqual(hq.periods, ['week', 'month', 'custom']);
  assert.equal(hq.dates, 2);
  assert.ok(hq.filters >= 6, `expected at least six detail filters, got ${hq.filters}`);
  assert.deepEqual(hq.headings, ['推荐 ID', '推荐人', '被推荐人', '来源渠道', '预约', '进店', '测听', '购机', '组织范围']);
  assert.equal(hq.rows, 1);
  assert.equal(hq.oldHierarchy, 0);
  assert.doesNotMatch(hq.text, /异常|待处理事项|异常结果/);
  const scopeGeometry = await cdp.evaluate(`(() => {
    const bar = document.querySelector('.ops-scopebar').getBoundingClientRect();
    const tabs = document.querySelector('.ops-scope-tabs').getBoundingClientRect();
    return { barMid: bar.left + bar.width / 2, tabsLeft: tabs.left, tabsRight: tabs.right, barRight: bar.right };
  })()`);
  assert.ok(scopeGeometry.tabsLeft > scopeGeometry.barMid && scopeGeometry.tabsRight <= scopeGeometry.barRight + 1, `organization tabs must stay on the right of the scope bar: ${JSON.stringify(scopeGeometry)}`);

  await cdp.evaluate(`(() => {
    const filter = document.querySelector('[data-dashboard-filter="stage"]');
    filter.value = 'TESTED';
    filter.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  assert.equal((await dashboardContract(cdp)).rows, 0, 'stage filter must remove the BOUND record from TESTED results');
  await cdp.evaluate(`(() => {
    const filter = document.querySelector('[data-dashboard-filter="stage"]');
    filter.value = 'all';
    filter.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  assert.equal((await dashboardContract(cdp)).rows, 1, 'clearing the stage filter must restore the scoped record');

  for (const [level, node] of [['REGION', 'EAST'], ['CITY', 'SHANGHAI'], ['STORE', 'STORE-XUHUI-001'], ['HQ', 'CN']]) {
    await cdp.click(`[data-dashboard-scope-tab="${level}"]`);
    const state = await dashboardContract(cdp);
    assert.equal(state.currentLevel, level);
    assert.equal(state.currentNode, node);
  }

  await cdp.click('[data-dashboard-period="month"]');
  const month = await dashboardContract(cdp);
  assert.equal(month.period, 'month');
  assert.equal(await cdp.evaluate(`document.querySelector('[data-dashboard-period="month"]').getAttribute('aria-pressed')`), 'true');

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const store = await dashboardContract(cdp);
  assert.deepEqual(store.labels, hq.labels);
  assert.deepEqual(store.scopeTabs, ['STORE']);
  assert.deepEqual(store.periods, ['week', 'month', 'custom']);
  assert.equal(store.oldHierarchy, 0);
  assert.doesNotMatch(store.text, /异常|待处理事项|总部视角|大区视角|城市视角/);
} finally {
  await cdp.close();
}

console.log('PASS dashboard five-stage cumulative KPI and ratio contract');
console.log('PASS dashboard period controls, detail filters, and referral records');
console.log('PASS HQ right-side scope tabs and store permission-safe tab');
