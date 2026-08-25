import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screenshots = path.join(root, 'artifacts', 'screenshots');

async function seedBoundReferral(cdp) {
  await cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND'].forEach((stage) => store.advance(stage));
  })()`);
}

async function state(cdp) {
  return cdp.evaluate(`(() => {
    const root = document.querySelector('[data-dashboard-root]');
    return {
      view: root?.dataset.view,
      scope: root?.dataset.permissionScope,
      node: root?.dataset.currentNode,
      level: root?.dataset.currentLevel,
      path: root?.dataset.scopePath,
      rows: document.querySelectorAll('[data-evidence-referral-id]').length,
      metrics: Object.fromEntries(Array.from(document.querySelectorAll('[data-dashboard-kpi]')).map((node) => [node.dataset.dashboardKpi, node.textContent.trim()])),
      tabs: Array.from(document.querySelectorAll('[data-dashboard-scope-tab]')).map((node) => [node.dataset.dashboardScopeTab, node.getAttribute('aria-pressed')]),
    };
  })()`);
}

async function evidence(cdp) {
  return cdp.evaluate(`Array.from(document.querySelectorAll('[data-evidence-referral-id]')).map((row) => ({
    referralId: row.dataset.evidenceReferralId,
    currentStage: row.dataset.currentStage,
    appointment: row.querySelector('[data-appointment]')?.textContent.trim(),
    arrival: row.querySelector('[data-arrival]')?.textContent.trim(),
    test: row.querySelector('[data-test]')?.textContent.trim(),
    purchase: row.querySelector('[data-purchase]')?.textContent.trim(),
  }))`);
}

function assertBound(model, surface) {
  assert.deepEqual(model.metrics, { referral: '1', appointment: '0', arrival: '0', test: '0', purchase: '0' }, `${surface} must derive five cumulative metrics from the BOUND record`);
  assert.deepEqual(model.rows, 1, `${surface} must show the scoped referral row`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  await mkdir(screenshots, { recursive: true });
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await seedBoundReferral(cdp);

  const hq = await state(cdp);
  assert.deepEqual({ view: hq.view, scope: hq.scope, node: hq.node, level: hq.level, path: hq.path }, { view: 'hq', scope: 'hq', node: 'CN', level: 'HQ', path: 'CN' });
  assertBound(hq, 'HQ dashboard');
  assert.deepEqual(await evidence(cdp), [{ referralId: 'REF-DEMO-001', currentStage: 'BOUND', appointment: '未提交', arrival: '待进店', test: '待测听', purchase: '待购机' }]);

  for (const [level, node, pathValue] of [
    ['REGION', 'EAST', 'CN/EAST'],
    ['CITY', 'SHANGHAI', 'CN/EAST/SHANGHAI'],
    ['STORE', 'STORE-XUHUI-001', 'CN/EAST/SHANGHAI/STORE-XUHUI-001'],
    ['HQ', 'CN', 'CN'],
  ]) {
    await cdp.click(`[data-dashboard-scope-tab="${level}"]`);
    const scoped = await state(cdp);
    assert.equal(scoped.node, node);
    assert.equal(scoped.level, level);
    assert.equal(scoped.path, pathValue);
    assert.equal(scoped.tabs.find(([key]) => key === level)?.[1], 'true');
  }

  const emptyResult = await cdp.evaluate(`window.AmplifonOps.drillTo('SOUTH')`);
  assert.equal(emptyResult.ok, true);
  const empty = await state(cdp);
  assert.deepEqual({ node: empty.node, level: empty.level, rows: empty.rows, metrics: empty.metrics }, {
    node: 'SOUTH', level: 'REGION', rows: 0,
    metrics: { referral: '0', appointment: '0', arrival: '0', test: '0', purchase: '0' },
  });

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  await cdp.screenshot(path.join(screenshots, 'figma-dashboard-hq-1440x900-default.png'));

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const store = await state(cdp);
  assert.deepEqual({ view: store.view, scope: store.scope, node: store.node, level: store.level, path: store.path }, {
    view: 'store', scope: 'store', node: 'STORE-XUHUI-001', level: 'STORE', path: 'STORE-XUHUI-001',
  });
  assertBound(store, 'Store dashboard');
  assert.deepEqual(store.tabs, [['STORE', 'true']]);
  assert.equal(await cdp.evaluate(`document.querySelectorAll('[data-org-node],[data-dashboard-breadcrumb-node]').length`), 0);
  assert.equal(await cdp.evaluate(`document.querySelector('[data-dashboard-root]').innerText.includes('异常')`), false);
  await cdp.screenshot(path.join(screenshots, 'figma-dashboard-store-1440x900-default.png'));
} finally {
  await cdp.close();
}

console.log('PASS HQ right-side scope tabs select HQ, region, city, and store');
console.log('PASS cumulative referral metrics and zero-state sibling scope');
console.log('PASS store dashboard remains permission-locked with no HQ drill controls');
