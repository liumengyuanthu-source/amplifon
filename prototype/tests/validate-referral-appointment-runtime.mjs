import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pageUrl = (file, query = '') => pathToFileURL(path.join(root, 'screens', file)).href + query;
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const visible = (node) => {
  if (!node || node.hidden) return false;
  const style = getComputedStyle(node); const rect = node.getBoundingClientRect();
  return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
};
const r4Html = readFileSync(path.join(root, 'screens', 'r4.html'), 'utf8');
const referralRuntime = readFileSync(path.join(root, 'shared', 'referral-demo.js'), 'utf8');

assert.doesNotMatch(r4Html + referralRuntime, /data-referral-advance|推进演示阶段|advanceProgress/);
assert.doesNotMatch(referralRuntime, /NEXT_STAGE|AmplifonReferralDemo[^\n]*advanceReferral/);

const cdp = await launchBrowser(root);
const navigate = async (target, viewport = MOBILE_390) => {
  const [file, query = ''] = target.split('?');
  await cdp.navigate(file, viewport);
  if (query) {
    await cdp.evaluate(`document.documentElement.dataset.pendingQueryNavigation = 'true'`);
    await cdp.send('Page.navigate', { url: pageUrl(file, `?${query}`) });
    await cdp.waitFor(
      `location.search === ${JSON.stringify(`?${query}`)}
        && document.documentElement.dataset.pendingQueryNavigation !== 'true'
        && document.readyState === 'complete'
        && document.documentElement.dataset.shellReady === 'true'
        && Boolean(window.AmplifonDemoStore)`,
      `${file} query runtime and shell`,
    );
    await cdp.stabilize({ resetScroll: true });
  }
};
try {
  // R1 → R2 → R3 → stores → appointment is the new boundary contract.
  try {
    await navigate('r1.html?identity=member');
    await cdp.click('[data-nav="r2.html"]');
    await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
    await cdp.waitFor("location.pathname.endsWith('/r3.html') && location.search === '?invitee=1'", 'direct invitee landing');
    await cdp.evaluate("document.querySelector('[data-referral-phone]').value='8826'");
    await cdp.click('[data-referral-verify]');
    await cdp.waitFor("window.AmplifonDemoStore.getState().referral.currentStage==='BOUND'", 'invitee bound');
    await cdp.click('[data-referral-store-entry]');
    await cdp.waitFor("document.body.dataset.referralFlow === 'true'", 'referral store list');
    const storeList = await cdp.evaluate(`({
      title: document.querySelector('header h1')?.textContent.trim(),
      stage: window.AmplifonDemoStore.getState().referral.currentStage,
      views: window.AmplifonDemoStore.getEvents().filter((event) => event.eventName === 'store_list_view'),
    })`);
    check(storeList.title === '选择服务门店' && storeList.stage === 'BOUND'
      && storeList.views.length === 1
      && JSON.stringify(storeList.views.map((event) => ({
        source: event.source,
        referralId: event.referralId,
        inviteeLeadId: event.inviteeLeadId,
        storeId: event.storeId,
        identityMode: event.identityMode,
        bindingStatus: event.bindingStatus,
      }))) === JSON.stringify([{
        source: 'referral', referralId: 'REF-DEMO-001', inviteeLeadId: 'LEAD-DEMO-001',
        storeId: 'STORE-XUHUI-001', identityMode: 'INVITEE', bindingStatus: 'BOUND',
      }]),
    `referral store list must identify its source without advancing stage (got ${JSON.stringify(storeList)})`);
    await cdp.click('[data-store-id="STORE-XUHUI-001"] [data-store-action="select"]');
    await cdp.waitFor("location.pathname.endsWith('/appointment.html')", 'appointment entry');

    const state = await cdp.evaluate(`window.AmplifonDemoStore.getState()`);
    const events = await cdp.evaluate(`window.AmplifonDemoStore.getEvents()`);
    const appointmentSurface = await cdp.evaluate(`(() => {
      const entry = document.querySelector('[data-appointment-entry]');
      const fields = Object.fromEntries(Array.from(document.querySelectorAll('[data-appointment-field]'))
        .map((node) => [node.dataset.appointmentField, node.textContent.trim()]));
      return {
        search: location.search,
        storeId: entry?.dataset.storeId,
        name: document.querySelector('input[name="name"]')?.value,
        phone: document.querySelector('input[name="phone"]')?.value,
        readonly: Array.from(document.querySelectorAll('[data-appointment-entry] input')).every((node) => node.readOnly),
        fields,
        boundary: document.querySelector('[data-appointment-boundary]')?.textContent.trim(),
        tabbar: Boolean(document.querySelector('.tabbar')),
        support: (${visible.toString()})(document.querySelector('[data-support-button]')),
        backTarget: document.body.dataset.backTarget,
      };
    })()`);
    assert.equal(state.referral.currentStage, 'BOUND');
    assert.equal(state.referral.inviteeLeadId, 'LEAD-DEMO-001');
    assert.equal(state.referral.storeId, 'STORE-XUHUI-001');
    assert.equal(state.store.selectedStoreId, 'STORE-XUHUI-001');
    assert.equal(Object.hasOwn(state, 'appointment'), false);
    assert.deepEqual(events.filter((event) => event.eventName === 'store_selected').map((event) => ({
      referralId: event.referralId,
      inviteeLeadId: event.inviteeLeadId,
      storeId: event.storeId,
      source: event.source,
      identityMode: event.identityMode,
      bindingStatus: event.bindingStatus,
    })), [{
      referralId: 'REF-DEMO-001', inviteeLeadId: 'LEAD-DEMO-001', storeId: 'STORE-XUHUI-001',
      source: 'referral', identityMode: 'INVITEE', bindingStatus: 'BOUND',
    }]);
    assert.deepEqual(events.filter((event) => event.eventName === 'appointment_page_view').map((event) => ({
      source: event.source,
      referralId: event.referralId,
      inviteeLeadId: event.inviteeLeadId,
      storeId: event.storeId,
      identityMode: event.identityMode,
      bindingStatus: event.bindingStatus,
    })), [{
      source: 'referral', referralId: 'REF-DEMO-001', inviteeLeadId: 'LEAD-DEMO-001',
      storeId: 'STORE-XUHUI-001', identityMode: 'INVITEE', bindingStatus: 'BOUND',
    }]);
    assert.equal(events.some((event) => /^appointment_(submit|confirmed|synced)$/.test(event.eventName)), false);
    assert.deepEqual(appointmentSurface, {
      search: '?flow=referral&store=STORE-XUHUI-001&invitee=LEAD-DEMO-001',
      storeId: 'STORE-XUHUI-001',
      name: '李伯伯',
      phone: '152****6755',
      readonly: true,
      fields: { date: '请选择日期', time: '请选择时间', staff: '请选择服务店员' },
      boundary: '本次原型演示到预约页面；后续沿用现有门店预约流程。',
      tabbar: false,
      support: true,
      backTarget: 'stores.html?flow=referral&invitee=LEAD-DEMO-001',
    });
  } catch (error) {
    failures.push(`referral → appointment journey: ${error.message}`);
  }

  // Guest and invitee R4 views must not disclose inviter-owned relationship facts.
  for (const identity of ['guest', 'invitee']) {
    try {
      await navigate(`r4.html?identity=${identity}`);
      const privacy = await cdp.evaluate(`(() => {
        const visible = ${visible.toString()};
        const text = document.querySelector('.app-scroll')?.innerText || '';
        return {
          mode: window.AmplifonDemoStore.getState().identity.mode,
          privateVisible: Array.from(document.querySelectorAll('[data-member-private="referral-progress"]')).some(visible),
          records: Array.from(document.querySelectorAll('[data-referral-record]')).filter(visible).length,
          forbiddenFacts: ['REF-DEMO-001', 'MEM-WANG-001', '李伯伯', '+500', '已到店', '已测听', '已成交'].some((token) => text.includes(token)),
          accessVisible: Array.from(document.querySelectorAll('[data-referral-access]')).some(visible),
          verify: Boolean(document.querySelector('[data-referral-access] [data-verify-member]')),
        };
      })()`);
      check(privacy.mode === identity.toUpperCase() && !privacy.privateVisible && privacy.records === 0 && !privacy.forbiddenFacts && privacy.accessVisible && privacy.verify,
        `R4 ${identity} privacy boundary (got ${JSON.stringify(privacy)})`);
    } catch (error) {
      failures.push(`R4 ${identity} privacy runtime: ${error.message}`);
    }
  }

  // Ordinary store selection remains isolated from the referral flow.
  try {
    await navigate('stores.html?identity=member');
    const before = await cdp.evaluate(`({ path: location.pathname, stage: window.AmplifonDemoStore.getState().referral.currentStage })`);
    await cdp.click('[data-store-id="STORE-XUHUI-001"] [data-store-action="select"]');
    const after = await cdp.evaluate(`({ path: location.pathname, store: window.AmplifonDemoStore.getState().store.selectedStoreId, stage: window.AmplifonDemoStore.getState().referral.currentStage })`);
    check(before.path.endsWith('/stores.html') && after.path.endsWith('/stores.html') && after.store === 'STORE-XUHUI-001' && after.stage === before.stage,
      `normal store selection must not enter referral appointment flow (got ${JSON.stringify({ before, after })})`);
  } catch (error) {
    failures.push(`normal store selection isolation: ${error.message}`);
  }

  // Appointment confirmation is feedback-only and cannot mutate DemoStore.
  try {
    await cdp.evaluate(`window.AmplifonDemoStore.reset()`);
    await cdp.send('Page.navigate', { url: pageUrl('appointment.html', '?flow=referral&store=STORE-XUHUI-001&invitee=LEAD-DEMO-001') });
    await cdp.waitFor("location.pathname.endsWith('/appointment.html')", 'appointment page');
    await cdp.waitFor('Boolean(window.AmplifonDemoStore)', 'appointment runtime');
    const before = await cdp.evaluate(`JSON.stringify(window.AmplifonDemoStore.getState())`);
    const beforeEventCount = await cdp.evaluate(`window.AmplifonDemoStore.getEvents().length`);
    await cdp.click('[data-appointment-confirm]');
    const feedback = await cdp.evaluate(`document.querySelector('[data-appointment-boundary]')?.textContent.trim() || ''`);
    const after = await cdp.evaluate(`JSON.stringify(window.AmplifonDemoStore.getState())`);
    const events = await cdp.evaluate(`window.AmplifonDemoStore.getEvents()`);
    check(feedback === '后续沿用现有门店预约流程，本次原型不提交预约' && before === after
      && events.length === beforeEventCount
      && events.filter((event) => event.eventName === 'appointment_page_view').length === 1
      && !events.some((event) => /^appointment_(submit|confirmed|synced)$/.test(event.eventName)),
    `appointment confirmation must be local feedback without state/event mutation (got ${JSON.stringify({ feedback, changed: before !== after, eventCountChanged: events.length !== beforeEventCount, appointmentPageViews: events.filter((event) => event.eventName === 'appointment_page_view').length, forbidden: events.filter((event) => /^appointment_(submit|confirmed|synced)$/.test(event.eventName)).map((event) => event.eventName) })})`);
  } catch (error) {
    failures.push(`appointment confirmation boundary: ${error.message}`);
  }

  // R4 displays the canonical BOUND truth; every visible control leaves it at BOUND.
  try {
    await navigate('r4.html?identity=member');
    await cdp.evaluate(`(() => { const store = window.AmplifonDemoStore; store.reset(); store.setIdentity('MEMBER'); for (const stage of ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND']) store.advanceReferral(stage); })()`);
    await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'R4 BOUND fixture');
    const surface = await cdp.evaluate(`(() => ({
      stage: window.AmplifonDemoStore.getState().referral.currentStage,
      bodyText: document.body.innerText.replace(/\\s+/g, ' '),
      referralId: document.querySelector('[data-referral-record]')?.dataset.referralId || '',
      records: Array.from(document.querySelectorAll('[data-referral-record]')).filter(${visible.toString()}).length,
      histories: document.querySelectorAll('[data-referral-history-record]').length,
      canonicalText: document.querySelector('[data-referral-record]')?.innerText.replace(/\\s+/g, ' ') || '',
      advanceControls: document.querySelectorAll('[data-referral-advance]').length,
    }))()`);
    check(surface.stage === 'BOUND' && surface.referralId === 'REF-DEMO-001' && surface.records === 1 && surface.histories === 2 && surface.advanceControls === 0,
      `R4 BOUND surface must contain one canonical record and no progression control (got ${JSON.stringify(surface)})`);
    check(/李叔叔 · 已购机.*\+30,000/.test(surface.canonicalText) && /周阿姨 · 已测听.*\+7,500 明日到账/.test(surface.bodyText) && /陈伯伯 · 已绑定.*待测听/.test(surface.bodyText),
      `R4 BOUND-backed demo surface must match the selected three-card reference (got ${JSON.stringify(surface.bodyText)})`);
    check(!/历史演示|生产数据与到账状态|奖励规则|60,000|累计推荐/.test(surface.bodyText),
      `R4 surface must not add non-reference annotations (got ${JSON.stringify(surface.bodyText)})`);

    const controlCount = await cdp.evaluate(`Array.from(document.querySelectorAll('button, a[href], [role="button"]')).filter(${visible.toString()}).length`);
    const afterEach = [];
    for (let index = 0; index < controlCount; index += 1) {
      await navigate('r4.html?identity=member');
      await cdp.evaluate(`(() => { const controls = Array.from(document.querySelectorAll('button, a[href], [role="button"]')).filter(${visible.toString()}); controls[${index}]?.setAttribute('data-test-r4-control', '${index}'); })()`);
      await cdp.click(`[data-test-r4-control="${index}"]`);
      afterEach.push(await cdp.evaluate(`window.AmplifonDemoStore.getState().referral.currentStage`));
    }
    check(afterEach.every((stage) => stage === 'BOUND'), `R4 visible controls must preserve BOUND (got ${JSON.stringify({ controlCount, afterEach })})`);
  } catch (error) {
    failures.push(`R4 control boundary: ${error.message}`);
  }
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Referral appointment boundary violations (${failures.length}):\n${failures.map((failure) => `- ${failure}`).join('\n')}`);
console.log('PASS referral → appointment boundary, privacy, store isolation, and no-submit contracts');
