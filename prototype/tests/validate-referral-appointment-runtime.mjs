import assert from 'node:assert/strict';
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

const cdp = await launchBrowser(root);
const navigate = async (target, viewport = MOBILE_390) => {
  const [file, query = ''] = target.split('?');
  await cdp.navigate(file, viewport);
  if (query) {
    await cdp.send('Page.navigate', { url: pageUrl(file, `?${query}`) });
    await cdp.waitFor(`location.search === ${JSON.stringify(`?${query}`)}`, `${file} query`);
    await cdp.waitFor('Boolean(window.AmplifonDemoStore)', `${file} runtime`);
  }
};
try {
  // R1 → R2 → R3 → stores → appointment is the new boundary contract.
  try {
    await navigate('r1.html?identity=member');
    await cdp.click('[data-nav="r2.html"]');
    await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
    await cdp.click('[data-invitee-demo-link]');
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
      && storeList.views.length === 1 && storeList.views[0].source === 'referral',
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
    })), [{ referralId: 'REF-DEMO-001', inviteeLeadId: 'LEAD-DEMO-001', storeId: 'STORE-XUHUI-001' }]);
    assert.deepEqual(events.filter((event) => event.eventName === 'appointment_page_view').map((event) => ({
      source: event.source,
      storeId: event.storeId,
    })), [{ source: 'referral', storeId: 'STORE-XUHUI-001' }]);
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

  // Any visible R4 controls must not advance the referral beyond BOUND.
  try {
    await navigate('r4.html?identity=member');
    await cdp.evaluate(`(() => { const store = window.AmplifonDemoStore; store.reset(); store.setIdentity('MEMBER'); for (const stage of ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND']) store.advanceReferral(stage); })()`);
    await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'R4 BOUND fixture');
    const initialStage = await cdp.evaluate(`window.AmplifonDemoStore.getState().referral.currentStage`);
    const controls = await cdp.evaluate(`(() => Array.from(document.querySelectorAll('[data-referral-advance]')).filter((node) => { const r = node.getBoundingClientRect(); return !node.hidden && !node.disabled && getComputedStyle(node).display !== 'none' && r.width > 0 && r.height > 0; }).map((node, index) => { node.setAttribute('data-test-r4-control', String(index)); return index; }))()`);
    const afterEach = [];
    for (const index of controls) {
      await cdp.click(`[data-test-r4-control="${index}"]`);
      afterEach.push(await cdp.evaluate(`window.AmplifonDemoStore.getState().referral.currentStage`));
    }
    check(initialStage === 'BOUND' && afterEach.every((stage) => stage === 'BOUND'), `R4 visible controls must not advance beyond BOUND (got ${JSON.stringify({ initialStage, controls, afterEach })})`);
  } catch (error) {
    failures.push(`R4 control boundary: ${error.message}`);
  }
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Referral appointment boundary violations (${failures.length}):\n${failures.map((failure) => `- ${failure}`).join('\n')}`);
console.log('PASS referral → appointment boundary, privacy, store isolation, and no-submit contracts');
