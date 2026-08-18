import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const traceabilityPath = path.join(canvasDirectory, 'traceability-data.js');
const opsShellPath = path.join(canvasDirectory, 'ops-shell.js');
const targetIds = [
  'MP-REFERRAL-01', 'MP-REFERRAL-02', 'MP-REFERRAL-03', 'MP-REFERRAL-04',
  'MP-POINTS-01', 'PC-DASHBOARD-01', 'PC-STORE-01', 'PC-EXCEPTION-01',
];
const consumerIds = new Set(targetIds.filter((id) => id.startsWith('MP-')));
const operationsIds = new Set(targetIds.filter((id) => id.startsWith('PC-')));
const activeTabs = {
  'MP-REFERRAL-01': 'benefits',
  'MP-REFERRAL-02': 'benefits',
  'MP-REFERRAL-03': 'benefits',
  'MP-REFERRAL-04': 'benefits',
  'MP-POINTS-01': 'benefits',
};
const canonicalAttributes = {
  'data-screen-id': (screen) => screen.screenId,
  'data-personas': (screen) => screen.personas.join(' '),
  'data-journeys': (screen) => screen.journeys.join(' '),
  'data-scenarios': (screen) => screen.scenarios.join(' '),
  'data-usecases': (screen) => screen.useCases.join(' '),
  'data-criteria': (screen) => screen.criteria.join(' '),
  'data-phase': (screen) => screen.phase,
  'data-required-states': (screen) => screen.requiredStates.join(' '),
};
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attributeValue = (tag, name) => tag.match(new RegExp(`\\b${escapeRegExp(name)}=(['"])(.*?)\\1`, 'i'))?.[2];
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const traceabilitySource = await readFile(traceabilityPath, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(traceabilitySource, sandbox, { filename: traceabilityPath });
const data = sandbox.window.AMPLIFON_TRACEABILITY;
expect(Boolean(data), 'canonical traceability data must evaluate');

let opsShellSource = '';
try {
  await access(opsShellPath, constants.R_OK);
  opsShellSource = await readFile(opsShellPath, 'utf8');
} catch (error) {
  failures.push(`missing ops-shell.js: ${error.message}`);
}

if (opsShellSource) {
  const opsSandbox = { window: {}, console };
  vm.createContext(opsSandbox);
  try { vm.runInContext(opsShellSource, opsSandbox, { filename: opsShellPath }); }
  catch (error) { failures.push(`ops-shell.js must evaluate without a DOM: ${error.message}`); }
  const contract = opsSandbox.window.AMPLIFON_OPS_SHELL;
  expect(JSON.stringify(contract?.stateContractFields) === JSON.stringify(['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']), 'ops shell must expose the six canonical evidence fields');
  expect(JSON.stringify(contract?.navigation?.map((item) => item.id)) === JSON.stringify(['dashboard', 'store', 'exception']), 'ops shell must expose dashboard/store/exception navigation');
  expect(/1440px/.test(opsShellSource) && /1024px/.test(opsShellSource), 'ops shell must declare responsive 1440 and 1024 layout bounds');
  expect(/data-state-contract-panel/.test(opsShellSource) && /data-state-contract-field/.test(opsShellSource), 'ops shell must render the evidence panel');
  expect(/application\/vnd\.ms-excel/.test(opsShellSource) && /\.download\s*=/.test(opsShellSource), 'ops shell must implement a local Excel-compatible Phase 1 download');
  expect(!/care-four-tabs|care-member-code|data-member-code-entry/.test(opsShellSource), 'ops shell must not contain consumer four-tab/member-code UI');
  expect(!/(?:fetch|XMLHttpRequest)\s*\(/.test(opsShellSource), 'ops shell must remain file:// compatible');
  for (const match of opsShellSource.matchAll(/font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px/gi)) {
    expect(Number(match[1]) >= 14, `ops-shell.js contains forbidden ${match[1]}px font-size`);
  }
}

const screens = targetIds.map((screenId) => data?.screens?.find((screen) => screen.screenId === screenId));
expect(screens.every(Boolean), 'all 8 business pages must exist in canonical data');
expect(new Set(screens.filter(Boolean).map((screen) => screen.htmlPath)).size === 8, 'the 8 business screens must resolve to distinct HTML files');

const pageSources = new Map();
for (const screen of screens.filter(Boolean)) {
  const pagePath = path.resolve(canvasDirectory, screen.htmlPath);
  let html = '';
  try { html = await readFile(pagePath, 'utf8'); }
  catch (error) { failures.push(`${screen.screenId} page is missing or unreadable: ${error.message}`); continue; }
  pageSources.set(screen.screenId, html);

  expect(/<!doctype html>/i.test(html), `${screen.screenId} must be an independent HTML document`);
  expect(html.includes('<link rel="stylesheet" href="../design-system.css">'), `${screen.screenId} must use Care UI`);
  expect(html.includes('<link rel="stylesheet" href="../business-pages.css">'), `${screen.screenId} must use shared business-page styles`);
  expect(html.includes('<script src="../traceability-data.js"></script>'), `${screen.screenId} must load canonical data locally`);
  expect(!/(?:src|href)=["']https?:\/\//i.test(html), `${screen.screenId} must not use remote dependencies`);
  expect(!/\b(?:fetch|XMLHttpRequest)\s*\(/.test(html), `${screen.screenId} must not use network reads`);

  const rootTag = html.match(new RegExp(`<main\\b[^>]*\\bid=(['"])${escapeRegExp(screen.screenId)}\\1[^>]*>`, 'i'))?.[0] ?? '';
  expect(Boolean(rootTag), `${screen.screenId} must have its canonical main root`);
  expect((html.match(new RegExp(`\\sid=(['"])${escapeRegExp(screen.screenId)}\\1`, 'gi')) ?? []).length === 1, `${screen.screenId} root id must occur once`);
  for (const [attribute, deriveExpected] of Object.entries(canonicalAttributes)) {
    const expected = deriveExpected(screen);
    const actual = attributeValue(rootTag, attribute);
    expect(actual === expected, `${screen.screenId} ${attribute} must exactly equal "${expected}"; found "${actual ?? '(missing)'}"`);
  }

  if (consumerIds.has(screen.screenId)) {
    expect(attributeValue(rootTag, 'data-shell-navigation') === 'care-four-tabs', `${screen.screenId} must use the consumer shell contract`);
    expect(attributeValue(rootTag, 'data-active-tab') === activeTabs[screen.screenId], `${screen.screenId} must map to the benefits tab`);
    expect(html.includes('<script src="../page-shell.js"></script>'), `${screen.screenId} must load page-shell.js`);
    expect(!html.includes('<script src="../ops-shell.js"></script>'), `${screen.screenId} must not load ops-shell.js`);
  } else {
    expect(attributeValue(rootTag, 'data-shell-navigation') === 'ops-navigation', `${screen.screenId} must use the operations shell contract`);
    expect(['dashboard', 'store', 'exception'].includes(attributeValue(rootTag, 'data-active-ops')), `${screen.screenId} must declare an operations nav target`);
    expect(html.includes('<script src="../ops-shell.js"></script>'), `${screen.screenId} must load ops-shell.js`);
    expect(!html.includes('<script src="../page-shell.js"></script>'), `${screen.screenId} must not load page-shell.js`);
    expect(!/care-four-tabs|care-tabs|care-member-code|data-member-code-entry/.test(html), `${screen.screenId} must not contain consumer navigation or member-code UI`);
  }

  for (const stateId of screen.requiredStates) {
    expect(new RegExp(`\\bdata-state-view=(['"])${escapeRegExp(stateId)}\\1`, 'i').test(html), `${screen.screenId} is missing required state view ${stateId}`);
    expect(screen.states.some((state) => state.stateId === stateId), `${screen.screenId} required state ${stateId} is missing from screen.states`);
  }
  for (const state of screen.states) {
    for (const field of ['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']) {
      expect(typeof state[field] === 'string' && state[field].trim() !== '', `${screen.screenId}.${state.stateId}.${field} must be non-empty`);
    }
  }
  const viewIds = [...html.matchAll(/\bdata-state-view=(['"])([a-z0-9-]+)\1/gi)].map((match) => match[2]);
  expect(new Set(viewIds).size === viewIds.length, `${screen.screenId} state views must not be duplicated`);
  expect(!/立即预约|开始预约|预约成功|立即兑换|兑换成功|限时抢|倒计时|仅剩\s*\d/.test(html), `${screen.screenId} must not promise booking/redemption or use anxiety/countdown copy`);
  for (const match of html.matchAll(/font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px/gi)) {
    expect(Number(match[1]) >= 14, `${screen.screenId} contains forbidden ${match[1]}px font-size`);
  }
  for (const match of html.matchAll(/<button\b([^>]*)>/gi)) {
    if (!/\bdisabled\b/i.test(match[1])) expect(/\bdata-action=(['"])[a-z0-9-]+\1/i.test(match[1]), `${screen.screenId} has a dead enabled button`);
  }
}

const textOf = (screenId) => visibleText(pageSources.get(screenId) ?? '');
const sourceOf = (screenId) => pageSources.get(screenId) ?? '';
const referral1 = textOf('MP-REFERRAL-01');
for (const required of ['推荐人权益', '好友权益', '90天保护期', '结算', '退机']) expect(referral1.includes(required), `MP-REFERRAL-01 must explain ${required}`);

const referral2 = sourceOf('MP-REFERRAL-02');
for (const action of ['generate', 'retry', 'copy-invite-code']) expect(new RegExp(`data-action=["']${action}["']`).test(referral2), `MP-REFERRAL-02 must expose ${action} feedback action`);
expect(/poster-readable-copy/.test(referral2) && /海报图片仅作视觉载体/.test(referral2), 'MP-REFERRAL-02 must keep invitation copy readable outside the image');

const referral3 = sourceOf('MP-REFERRAL-03');
expect(referral3.indexOf('授权用途') >= 0 && referral3.indexOf('授权用途') < referral3.indexOf('data-action="authorize"'), 'MP-REFERRAL-03 must explain purpose before authorization');
expect(/data-action="exit"/.test(referral3), 'MP-REFERRAL-03 must let a rejected user exit');
expect(/重复提交不会重复绑定|幂等/.test(referral3), 'MP-REFERRAL-03 must explain idempotent repeat submit');

const referral4 = textOf('MP-REFERRAL-04');
for (const system of ['CRM：待确认', 'YS：待确认', 'SCRM：待确认', 'T+0', 'T+1']) expect(referral4.includes(system), `MP-REFERRAL-04 must visibly show ${system}`);

const points = sourceOf('MP-POINTS-01');
expect(/data-account="usable"/.test(points) && /data-account="tier"/.test(points), 'MP-POINTS-01 must separate usable and tier accounts');
for (const field of ['data-ledger-source', 'data-ledger-time', 'data-ledger-reason', 'data-ledger-status']) expect(new RegExp(field).test(points), `MP-POINTS-01 entries must expose ${field}`);
expect(/退机扣回/.test(points), 'MP-POINTS-01 must show return deduction');

const dashboard = sourceOf('PC-DASHBOARD-01');
expect(/漏斗口径/.test(dashboard) && /数据源：待确认/.test(dashboard), 'PC-DASHBOARD-01 must show funnel definitions and unknown sources');
expect(/白金会员占比\s*3%/.test(dashboard) && /业务观察/.test(dashboard), 'PC-DASHBOARD-01 must label Platinum 3% as observation only');
expect(/Excel/.test(dashboard) && /data-action="export-excel"/.test(dashboard), 'PC-DASHBOARD-01 must offer Phase 1 Excel export');
expect(!/定期推送|订阅推送|Phase 2 锁定/.test(dashboard), 'PC-DASHBOARD-01 must not expose periodic push, subscription push, or a Phase 2 lock');

const store = textOf('PC-STORE-01');
for (const required of ['补绑', '异常', '人工兜底', '权限：待确认', '审计证据：待确认', '写入接口：待确认']) expect(store.includes(required), `PC-STORE-01 must show ${required}`);
expect(!/已写入\s*(?:CRM|SCRM)|写入成功/.test(store), 'PC-STORE-01 must not claim an unconfirmed write API');

const exception = textOf('PC-EXCEPTION-01');
for (const required of ['重复推荐', '保护期冲突', '退机', '迁移', '原因码：待确认', '处理权限：待确认', '审计证据：待确认']) expect(exception.includes(required), `PC-EXCEPTION-01 must show ${required}`);

if (failures.length) {
  console.error(`FAIL required states and evidence contracts for 8 pages (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS required states and evidence contracts for 8 pages');
}
