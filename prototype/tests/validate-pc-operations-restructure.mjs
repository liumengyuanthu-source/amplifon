import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

async function navModel(cdp) {
  return cdp.evaluate(`Array.from(document.querySelectorAll('[data-pc-nav]')).map((node) => ({
    key: node.dataset.navKey,
    group: node.dataset.navGroup,
    href: node.getAttribute('href'),
    visible: Boolean(node.offsetWidth && node.offsetHeight),
  }))`);
}

const cdp = await launchBrowser(root);
try {
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const hqNav = await navModel(cdp);
  check(
    JSON.stringify(hqNav.map((item) => item.key)) === JSON.stringify(['dashboard', 'analytics', 'bindings', 'rewards', 'members', 'reports', 'rules', 'exceptions']),
    `HQ navigation must expose the four-layer IA without ambassador dashboard (got ${JSON.stringify(hqNav)})`,
  );
  check(hqNav.every((item) => item.visible && item.href && !item.href.startsWith('#')), 'HQ navigation must use visible real local routes');
  check(hqNav.find((item) => item.key === 'analytics')?.group === 'wechat', 'We分析 must be a distinct native-platform group');
  check(['bindings', 'rewards', 'members'].every((key) => hqNav.find((item) => item.key === key)?.group === 'scrm'), 'SCRM operations must group binding, rewards, and members');
  check(['rules', 'exceptions'].every((key) => hqNav.find((item) => item.key === key)?.group === 'it'), 'rules and exceptions must be visibly grouped as IT-only');

  const hierarchy = await cdp.evaluate(`({
    levels: window.AmplifonOrganizationHierarchy.levels,
    rootChildren: window.AmplifonOrganizationHierarchy.nodes.CN.children,
    eastChildren: window.AmplifonOrganizationHierarchy.nodes.EAST.children,
  })`);
  check(JSON.stringify(hierarchy.levels) === JSON.stringify(['HQ', 'REGION', 'CITY', 'STORE']), `hierarchy must be four-level (got ${JSON.stringify(hierarchy)})`);
  check(JSON.stringify(hierarchy.rootChildren) === JSON.stringify(['EAST', 'SOUTH']), 'HQ must show direct region children');
  check(JSON.stringify(hierarchy.eastChildren) === JSON.stringify(['SHANGHAI']), 'region must drill directly to city');

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const storeNav = await navModel(cdp);
  check(
    JSON.stringify(storeNav.map((item) => item.key)) === JSON.stringify(['dashboard', 'bindings', 'rewards', 'members', 'reports']),
    `store navigation must omit We分析 and IT controls (got ${JSON.stringify(storeNav)})`,
  );
  check(storeNav.every((item) => item.key === 'dashboard' || new URL(item.href, 'https://local.invalid/').searchParams.get('scope') === 'store'), 'store routes must preserve scope=store');

  await cdp.navigate('analytics.html', DESKTOP_1440);
  const analytics = await cdp.evaluate(`({
    native: document.querySelector('[data-platform-native]')?.dataset.platformNative,
    text: document.body.innerText,
    metrics: Array.from(document.querySelectorAll('[data-we-metric]')).map((node) => node.textContent.trim()),
    eventCodes: Array.from(document.querySelectorAll('[data-event-code]')).map((node) => node.dataset.eventCode),
    pressed: Array.from(document.querySelectorAll('[data-we-metric]')).map((node) => node.getAttribute('aria-pressed')),
  })`);
  check(analytics.native === 'we-analysis', 'monitoring page must identify We分析 as the native platform source');
  check(['访问人数', '打开次数', '访问页面数'].every((label) => analytics.metrics.includes(label)), `We分析 must expose native core metrics (got ${JSON.stringify(analytics.metrics)})`);
  check(/不自建|微信原生后台/.test(analytics.text) && /待 IT 确认/.test(analytics.text), 'We分析 page must state native ownership and integration boundary');
  check(analytics.eventCodes.length >= 8 && new Set(analytics.eventCodes).size === analytics.eventCodes.length, `event mapping must expose at least eight unique Amplifon event codes (got ${JSON.stringify(analytics.eventCodes)})`);
  await cdp.click('[data-we-metric="open-count"]');
  check(await cdp.evaluate(`document.querySelector('[data-we-metric="open-count"]').getAttribute('aria-pressed')`) === 'true', 'native metric selector must be interactive');

  await cdp.navigate('rewards.html', DESKTOP_1440);
  const rewards = await cdp.evaluate(`({
    text: document.body.innerText,
    filters: document.querySelectorAll('[data-ops-filter]').length,
    kpis: document.querySelectorAll('[data-reward-summary]').length,
    tabs: Array.from(document.querySelectorAll('[data-reward-tab]')).map((node) => node.dataset.rewardTab),
    gap: parseFloat(getComputedStyle(document.querySelector('[data-reward-details]')).marginTop),
  })`);
  check(/积分与奖励总览/.test(rewards.text) && !/本地推荐奖励/.test(rewards.text), 'rewards page must use the business summary name instead of local referral reward');
  check(rewards.filters >= 5 && rewards.kpis >= 4, `rewards must expose filters and summary KPIs (got ${JSON.stringify(rewards)})`);
  check(JSON.stringify(rewards.tabs) === JSON.stringify(['ledger', 'relationships']), `rewards must separate ledger and relationships (got ${JSON.stringify(rewards.tabs)})`);
  check(rewards.gap >= 24, `reward details must be visually separated from summary (got ${rewards.gap}px)`);
  await cdp.click('[data-reward-tab="relationships"]');
  check(await cdp.evaluate(`!document.querySelector('[data-reward-panel="relationships"]').hidden && document.querySelector('[data-reward-panel="ledger"]').hidden`), 'reward tabs must switch visible detail content');

  await cdp.navigate('members.html', DESKTOP_1440);
  const members = await cdp.evaluate(`({
    text: document.body.innerText,
    tiers: Array.from(document.querySelectorAll('[data-member-tier]')).map((node) => node.dataset.memberTier),
    filters: document.querySelectorAll('[data-ops-filter]').length,
    updates: document.querySelectorAll('[data-level-update]').length,
  })`);
  check(JSON.stringify(members.tiers) === JSON.stringify(['玲珑会员', '银卡会员', '金卡会员', '复聪大使']), `member dashboard must use four approved tiers (got ${JSON.stringify(members.tiers)})`);
  check(members.filters >= 4 && members.updates >= 2, `member dashboard must include filters and update records (got ${JSON.stringify(members)})`);
  check(!/字段规则|L1|L2|L3|L4/.test(members.text), 'member operations must not expose field-rule or L1-L4 copy');

  await cdp.navigate('reports.html', DESKTOP_1440);
  const reports = await cdp.evaluate(`({
    text: document.body.innerText,
    orgOptions: document.querySelectorAll('[data-report-org] input[type="checkbox"]').length,
    metrics: document.querySelectorAll('[data-report-metric]').length,
    checked: document.querySelectorAll('[data-report-metric]:checked').length,
    activity: Boolean(document.querySelector('[data-report-activity]')),
    generate: Boolean(document.querySelector('[data-generate-report]')),
    template: Boolean(document.querySelector('[data-download-template]')),
  })`);
  check(reports.orgOptions >= 4 && reports.activity, `reports must support organization multi-select and activity filtering (got ${JSON.stringify(reports)})`);
  check(reports.metrics >= 12 && reports.checked === reports.metrics, `report metrics must be default checked and individually cancellable (got ${JSON.stringify(reports)})`);
  check(reports.generate && reports.template, 'reports must expose on-demand Excel generation and template download');
  check(!/定期推送|订阅|自动邮件/.test(reports.text), 'reports must not expose scheduled push or subscriptions');
  await cdp.click('[data-report-metric]');
  check(await cdp.evaluate(`document.querySelectorAll('[data-report-metric]:checked').length`) === reports.metrics - 1, 'report metrics must be individually cancellable');
  await cdp.click('[data-generate-report]');
  check(await cdp.evaluate(`document.querySelector('[data-report-feedback]')?.dataset.reportFeedback`) === 'generated', 'on-demand report action must provide explicit local feedback');
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `PC operations restructure violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS PC four-layer information architecture and role-safe navigation');
console.log('PASS native We分析 framing and Amplifon event-code mapping');
console.log('PASS SCRM reward/member operations and on-demand report interactions');
