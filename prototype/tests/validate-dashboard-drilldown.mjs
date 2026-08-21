import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screens = path.join(root, 'screens');
const hierarchy = ['HQ', 'REGION_GROUP', 'REGION', 'CITY', 'STORE'];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

function selectorAttribute(source, selector, attribute) {
  const pattern = new RegExp(`<[^>]+${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*\\b${attribute}=["']([^"']+)["']`, 'i');
  return source.match(pattern)?.[1] ?? '';
}

const [hqSource, storeSource, runtimeSource] = await Promise.all([
  readFile(path.join(screens, 'dashboard.html'), 'utf8'),
  readFile(path.join(screens, 'dashboard_store.html'), 'utf8'),
  readFile(path.join(root, 'shared', 'ops-runtime.js'), 'utf8'),
]);

check(selectorAttribute(hqSource, 'data-dashboard-root', 'data-view') === 'hq', 'HQ dashboard must declare data-dashboard-root data-view="hq"');
check(selectorAttribute(storeSource, 'data-dashboard-root', 'data-view') === 'store', 'store dashboard must declare data-dashboard-root data-view="store"');
check(!/data-org-level=["'](?:HQ|REGION_GROUP|REGION|CITY)["']/.test(storeSource), 'store dashboard must not expose HQ hierarchy controls');
check(!/定期推送|订阅推送|预约回店|家庭协同/.test(`${hqSource}\n${storeSource}`), 'dashboard pages must not expose periodic push, appointment, or family coordination');
for (const api of ['setDashboardView', 'drillTo', 'getAllowedChildren']) {
  check(new RegExp(`\\b${api}\\b`).test(runtimeSource), `ops runtime must expose ${api}`);
}

// Static contract failures are intentional before the browser stage. This keeps
// RED diagnostic even when the local Chrome sandbox is unavailable.
if (failures.length) {
  assert.equal(failures.length, 0, `Dashboard static contract violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const hqRoot = await cdp.evaluate(`(() => {
    const root = document.querySelector('[data-dashboard-root]');
    return root && { view: root.dataset.view, scope: root.dataset.permissionScope, level: root.dataset.currentLevel, node: root.dataset.currentNode };
  })()`);
  check(JSON.stringify(hqRoot) === JSON.stringify({ view: 'hq', scope: 'hq', level: 'HQ', node: 'CN' }), `HQ must start at its authorized CN root (got ${JSON.stringify(hqRoot)})`);

  for (let index = 1; index < hierarchy.length; index += 1) {
    const expectedLevel = hierarchy[index];
    const currentNode = await cdp.evaluate(`document.querySelector('[data-dashboard-root]')?.dataset.currentNode`);
    const children = await cdp.evaluate(`window.AmplifonOps.getAllowedChildren(${JSON.stringify(currentNode)})`);
    check(Array.isArray(children) && children.length > 0, `${currentNode} must expose direct children only`);
    const child = children?.[0];
    await cdp.click(`[data-org-node="${child}"]`);
    const reached = await cdp.evaluate(`(() => {
      const root = document.querySelector('[data-dashboard-root]');
      return { level: root?.dataset.currentLevel, node: root?.dataset.currentNode, path: root?.dataset.scopePath };
    })()`);
    check(reached?.level === expectedLevel, `drill to ${child} must reach ${expectedLevel}, got ${JSON.stringify(reached)}`);
    check(reached?.path?.split('/').length === index + 1, `scope breadcrumb must synchronize after ${expectedLevel}`);
  }

  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const jump = await cdp.evaluate(`window.AmplifonOps.drillTo('SHANGHAI')`);
  const afterJump = await cdp.evaluate(`(() => {
    const root = document.querySelector('[data-dashboard-root]');
    return { level: root?.dataset.currentLevel, node: root?.dataset.currentNode, error: root?.dataset.drillError };
  })()`);
  check(jump?.code === 'DRILLDOWN_LEVEL_MISMATCH', `HQ -> CITY jump must reject with DRILLDOWN_LEVEL_MISMATCH, got ${JSON.stringify(jump)}`);
  check(afterJump?.level === 'HQ' && afterJump?.node === 'CN', `rejected jump must preserve HQ root, got ${JSON.stringify(afterJump)}`);

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const storeRoot = await cdp.evaluate(`(() => {
    const root = document.querySelector('[data-dashboard-root]');
    return root && { view: root.dataset.view, scope: root.dataset.permissionScope, level: root.dataset.currentLevel, node: root.dataset.currentNode, path: root.dataset.scopePath };
  })()`);
  check(JSON.stringify(storeRoot) === JSON.stringify({ view: 'store', scope: 'store', level: 'STORE', node: 'STORE-XUHUI-001', path: 'STORE-XUHUI-001' }), `store view must stay locked to its authorized store without HQ path disclosure (got ${JSON.stringify(storeRoot)})`);
  check(await cdp.evaluate(`document.querySelectorAll('[data-org-level]').length === 0`), 'store view must render no HQ hierarchy controls');
  const promotion = await cdp.evaluate(`window.AmplifonOps.setDashboardView('hq')`);
  check(promotion?.code === 'DASHBOARD_SCOPE_FORBIDDEN', `store view must reject HQ promotion, got ${JSON.stringify(promotion)}`);

  await cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    store.advance('SHARED'); store.advance('VIEWED'); store.advance('AUTHORIZED'); store.advance('BOUND');
    store.advance('ARRIVED'); store.advance('TESTED'); store.advance('PURCHASED'); store.issueReferralReward(500);
  })()`);
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const evidence = await cdp.evaluate(`(() => {
    const row = document.querySelector('[data-evidence-referral-id="REF-DEMO-001"]');
    return row && {
      inviter: row.querySelector('[data-inviter]')?.textContent.trim(),
      stage: row.querySelector('[data-stage]')?.textContent.trim(),
      reward: row.querySelector('[data-reward-status]')?.textContent.trim(),
      scope: row.closest('[data-dashboard-root]')?.dataset.scopePath,
    };
  })()`);
  check(evidence?.inviter === '王阿姨', `evidence must retain DemoStore inviter, got ${JSON.stringify(evidence)}`);
  check(evidence?.stage === 'PURCHASED' && evidence?.reward === 'ISSUED', `dashboard evidence must sync the DemoStore referral stage and reward after reload, got ${JSON.stringify(evidence)}`);
  check(!/待 IT 接口确认/.test(evidence?.stage ?? '') && !/待 IT 接口确认/.test(evidence?.reward ?? ''), 'known DemoStore fields must not be replaced with IT placeholders');
  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const storeEvidence = await cdp.evaluate(`(() => {
    const row = document.querySelector('[data-evidence-referral-id="REF-DEMO-001"]');
    return row && { stage: row.querySelector('[data-stage]')?.textContent.trim(), reward: row.querySelector('[data-reward-status]')?.textContent.trim() };
  })()`);
  check(storeEvidence?.stage === 'PURCHASED' && storeEvidence?.reward === 'ISSUED', `store dashboard must reuse the persisted DemoStore referral evidence, got ${JSON.stringify(storeEvidence)}`);
  await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', 'dashboard-store-1440x900-default.png'));
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Dashboard drilldown violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS HQ/store authorization and desktop-only dashboard roots');
console.log('PASS five-level direct-child drilldown, breadcrumb scope sync, and jump rejection');
console.log('PASS store lock with no HQ hierarchy or promotion path');
console.log('PASS DemoStore referral stage/reward evidence persists across both dashboard reloads');
