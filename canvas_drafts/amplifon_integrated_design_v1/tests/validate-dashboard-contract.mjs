import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const expectedScopes = ['HQ', 'STORE'];
const expectedLevels = ['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE'];
const expectedStates = ['HQ_VIEW', 'STORE_VIEW', 'PARTIAL-SCOPE', 'STALE-DATA', 'PARTIAL-DATA', 'STORE-LEAF', 'UNAVAILABLE'];
const expectedCriteria = ['Q-OPS-01', 'Q-OPS-02', 'Q-OPS-03', 'Q-OPS-04', 'Q-OPS-05', 'Q-OPS-06', 'Q-OPS-07', 'Q-OPS-08'];
const expectedMetrics = ['INVITES', 'BIND_RATE', 'TEST_CONVERSION', 'PURCHASE_CONVERSION', 'POINTS_ACCURACY'];
const forbiddenCopy = /定期推送|订阅推送|Phase 2 锁定/;
const expectedNavigation = [
  ['dashboard', '总览'],
  ['referral-binding', '推荐 / 绑定'],
  ['points-reconciliation', '积分 / 对账'],
  ['membership-levels', '会员 / 等级'],
  ['ambassador-migration', '大使迁移'],
  ['business-report', '经营报告'],
];
const expectedKpis = [
  ['INVITES', '本月发起邀请'],
  ['BIND_RATE', '绑定率'],
  ['TEST_CONVERSION', '测听转化率'],
  ['PURCHASE_CONVERSION', '购机转化率'],
  ['POINTS_ACCURACY', '积分发放准确率（T+0/T+1）'],
];

const testDir = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.resolve(testDir, '..', 'traceability-data.js');
const htmlPath = path.resolve(testDir, '..', 'pages', 'pc-dashboard-01.html');
const source = await readFile(dataPath, 'utf8');
const html = await readFile(htmlPath, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: dataPath });

const data = sandbox.window.AMPLIFON_TRACEABILITY;
const dashboard = data?.screens?.find((screen) => screen.screenId === 'PC-DASHBOARD-01');
const errors = [];
const expect = (condition, message) => {
  if (!condition) errors.push(message);
};
const exactIds = (actual, expected, field) => {
  expect(Array.isArray(actual), `${field} must be an array`);
  if (Array.isArray(actual)) expect(JSON.stringify(actual) === JSON.stringify(expected), `${field} must equal ${JSON.stringify(expected)}`);
};

expect(dashboard, 'PC-DASHBOARD-01 is missing');
const contract = dashboard?.dashboardContract;
expect(contract && typeof contract === 'object', 'PC-DASHBOARD-01.dashboardContract is missing');
exactIds(contract?.viewScopes, expectedScopes, 'dashboardContract.viewScopes');
exactIds(contract?.hierarchyLevels, expectedLevels, 'dashboardContract.hierarchyLevels');
exactIds(contract?.stateIds, expectedStates, 'dashboardContract.stateIds');
exactIds(contract?.metricIds, expectedMetrics, 'dashboardContract.metricIds');
exactIds(contract?.metrics, expectedMetrics, 'dashboardContract.metrics');
exactIds(contract?.reportCapabilities, ['MONTHLY_EXCEL'], 'dashboardContract.reportCapabilities');
exactIds(contract?.pushCapabilities, [], 'dashboardContract.pushCapabilities');
expect(!forbiddenCopy.test(JSON.stringify(contract ?? {})), 'dashboard contract must not contain forbidden push copy');

const hasAttribute = (name, value) => new RegExp(`\\b${name}=["']${value}["']`).test(html);
const hasText = (value) => html.includes(value);
const blocks = (tag, attribute) => [...html.matchAll(new RegExp(`<${tag}\\b(?=[^>]*\\b${attribute}=["'][^"']+["'])[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'))].map((match) => match[0]);
const blockFor = (tag, attribute, value) => blocks(tag, attribute).find((block) => new RegExp(`\\b${attribute}=["']${value}["']`).test(block)) ?? '';
const requiredModules = ['kpi-strip', 'referral-funnel', 'hierarchy-table', 'membership-distribution', 'ambassador-migration', 'exceptions', 'report-center'];
for (const moduleId of requiredModules) {
  expect(hasAttribute('data-dashboard-module', moduleId), `dashboard DOM is missing module ${moduleId}`);
}
for (const scope of expectedScopes) {
  expect(hasAttribute('data-dashboard-view', scope), `dashboard DOM is missing ${scope} view marker`);
}
for (const stateId of expectedStates) {
  expect(hasAttribute('data-state-id', stateId), `dashboard DOM is missing canonical state marker ${stateId}`);
}
for (const [destination, label] of expectedNavigation) {
  const link = blockFor('a', 'data-dashboard-destination', destination);
  expect(link && link.includes(label), `dashboard navigation is missing ${destination} / ${label}`);
}
const kpiCards = blocks('article', 'data-dashboard-kpi');
expect(kpiCards.length === 5, `dashboard must render exactly five semantic KPI cards, found ${kpiCards.length}`);
for (const [metricId, label] of expectedKpis) {
  const card = blockFor('article', 'data-dashboard-kpi', metricId);
  expect(card && card.includes(label), `dashboard KPI ${metricId} is missing label ${label}`);
  for (const field of ['label', 'value', 'definition', 'comparison', 'source', 'status']) {
    expect(new RegExp(`\\bdata-kpi-field=["']${field}["']`).test(card), `dashboard KPI ${metricId} is missing ${field}`);
  }
}
expect(/data-hierarchy-path=["'][^"']+["']/.test(html), 'dashboard DOM must expose a hierarchy path marker');
expect(/data-drill-target=["'][^"']+["']/.test(html), 'dashboard DOM must expose a drill target marker');
expect(!/data-dashboard-action=["']select-store-leaf["']/.test(html), 'dashboard must not expose a skip-to-STORE action');
const initialChildRows = blocks('tr', 'data-dashboard-child-row');
expect(initialChildRows.length === 1 && /data-hierarchy-level=["']REGION["']/.test(initialChildRows[0]), 'initial hierarchy table must render the GLOBAL direct-child level only');
for (const stage of ['invite', 'bind', 'hearing-test', 'purchase']) {
  const row = blockFor('tr', 'data-funnel-stage', stage);
  for (const field of ['value', 'conversion', 'context', 'source', 'evidence']) {
    expect(new RegExp(`\\bdata-funnel-field=["']${field}["']`).test(row), `funnel stage ${stage} is missing ${field}`);
  }
}
for (const [type, label] of [['arrived-unbound', '已到店未绑定'], ['protection-warning', '保护期预警'], ['migration-inactive', '迁移未激活'], ['points-discrepancy', '积分对账差异']]) {
  expect(blockFor('li', 'data-exception-type', type).includes(label), `exceptions module is missing ${label}`);
}
for (const [type, label] of [['mapped', '已映射'], ['pending-activation', '待激活'], ['store-claim', '门店认领'], ['exception-list', '异常清单']]) {
  expect(blockFor('li', 'data-migration-status', type).includes(label), `migration module is missing ${label}`);
}
const reportCenter = blockFor('article', 'data-dashboard-module', 'report-center');
expect(/data-action=["']generate-monthly-report["']/.test(reportCenter), 'report center must expose monthly report generation');
expect(/data-action=["']export-excel["']/.test(reportCenter), 'report center must expose Excel export');
const reportActions = [...reportCenter.matchAll(/\bdata-action=["']([^"']+)["']/g)].map((match) => match[1]);
expect(JSON.stringify(reportActions) === JSON.stringify(['generate-monthly-report', 'export-excel']), 'report center must contain monthly generation and Excel export actions only');
expect(hasText('待确认'), 'dashboard DOM must visibly disclose unresolved information as 待确认');
expect(/screen\.dashboardContract/.test(html), 'dashboard DOM must consume screen.dashboardContract');
expect(!forbiddenCopy.test(html), 'dashboard DOM must not contain forbidden push or Phase 2 copy');

const states = new Map((dashboard?.states ?? []).map((state) => [state.stateId, state]));
for (const stateId of expectedStates) {
  const state = states.get(stateId);
  expect(state, `dashboard state ${stateId} is missing`);
  for (const field of ['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']) {
    expect(typeof state?.[field] === 'string' && state[field].trim() !== '', `dashboard state ${stateId}.${field} must be non-empty`);
  }
}
expect(states.get('STORE-LEAF')?.drillAction === null, 'STORE-LEAF must have no drill action');
expect(states.get('STORE_VIEW')?.scopeLocked === true, 'STORE_VIEW must lock STORE scope');

const criteriaById = new Map((data?.criteria ?? []).map((criterion) => [criterion.criterionId, criterion]));
for (const criterionId of expectedCriteria) {
  const criterion = criteriaById.get(criterionId);
  expect(criterion, `criterion ${criterionId} is missing`);
  for (const field of ['title', 'acceptance']) {
    expect(typeof criterion?.[field] === 'string' && criterion[field].trim() !== '', `criterion ${criterionId}.${field} must be non-empty Chinese text`);
    expect(/[\u3400-\u9fff]/.test(criterion?.[field] ?? ''), `criterion ${criterionId}.${field} must contain Chinese text`);
  }
}
exactIds(contract?.criteriaIds, expectedCriteria, 'dashboardContract.criteriaIds');
exactIds(dashboard?.criteria?.filter((criterionId) => criterionId.startsWith('Q-OPS-')), expectedCriteria, 'PC-DASHBOARD-01.criteria Q-OPS mapping');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('PASS dashboard scopes/levels/metrics/report contract');
  console.log('PASS dashboard state evidence fields');
  console.log('PASS dashboard criteria mappings');
  console.log('PASS dashboard push capability absent');
  console.log('PASS dashboard semantic navigation, direct-child hierarchy, KPI/funnel evidence, exceptions, migration, and report actions');
  console.log('PASS dashboard DOM is free of push and Phase 2 copy');
}
