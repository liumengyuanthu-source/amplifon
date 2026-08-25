import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function currentFile(cdp) {
  return cdp.evaluate("location.pathname.split('/').pop()");
}

async function bodyText(cdp) {
  return cdp.evaluate("document.body.innerText.replace(/\\s+/g, ' ').trim()");
}

async function visible(cdp, selector) {
  return cdp.evaluate(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    if (!node) return false;
    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  })()`);
}

async function navigateWithIdentity(cdp, file, identity) {
  await cdp.navigate(file, MOBILE_390);
  await cdp.evaluate(`history.replaceState(null, '', ${JSON.stringify(`?identity=${identity}`)}); window.AmplifonFigmaState.initializeIdentity();`);
  await cdp.waitFor(`document.body.dataset.identityMode === ${JSON.stringify(identity)}`, `${file} ${identity} identity`);
}

async function beginStoreIntentCapture(cdp) {
  await cdp.evaluate(`(() => {
    const original = window.AmplifonMockApi.request;
    window.__storeIntents = [];
    window.__newContextRequests = [];
    const captureNewContext = (primitive, target, contextName) => {
      window.__newContextRequests.push({
        primitive,
        target: target == null ? '' : String(target),
        contextName: contextName == null ? '' : String(contextName),
      });
    };
    window.open = function (target, contextName) {
      captureNewContext('window.open', target, contextName);
      return null;
    };
    const originalAnchorClick = window.HTMLAnchorElement.prototype.click;
    window.HTMLAnchorElement.prototype.click = function () {
      const contextName = (this.getAttribute('target') || '').toLowerCase();
      if (contextName && !['_self', '_top', '_parent'].includes(contextName)) {
        captureNewContext('anchor.click', this.getAttribute('href') || this.href, contextName);
        return;
      }
      return originalAnchorClick.call(this);
    };
    window.AmplifonMockApi.request = function (name, payload, options) {
      if (name === 'store.intent') window.__storeIntents.push({ name, payload });
      return original.call(this, name, payload, Object.assign({}, options, { delay: 0 }));
    };
  })()`);
}

async function checkNoNewContextRequests(cdp, pageName) {
  const requests = await cdp.evaluate('window.__newContextRequests');
  const externalTargets = requests.filter((request) => /^(?:https?:|tel:|geo:)/i.test(request.target));
  check(requests.length === 0, `${pageName} store actions should make zero new-context calls (got ${JSON.stringify(requests)})`);
  check(externalTargets.length === 0, `${pageName} store actions should request zero external targets (got ${JSON.stringify(externalTargets)})`);
}

async function exerciseStoreActions(cdp, rootSelector, storeId, pageName) {
  const expectedFeedback = {
    phone: '未发起电话呼叫',
    navigation: '未打开地图',
    select: '未创建、确认或同步预约',
  };
  for (const action of ['phone', 'navigation', 'select']) {
    await cdp.click(`${rootSelector} [data-store-action="${action}"]`);
    await cdp.waitFor(
      `document.querySelector('[data-store-feedback]')?.dataset.feedbackAction === ${JSON.stringify(action)}`,
      `${pageName} ${action} demo feedback`,
    );
    check(
      (await bodyText(cdp)).includes(expectedFeedback[action]),
      `${pageName} ${action} feedback should explicitly say ${expectedFeedback[action]}`,
    );
    check(await currentFile(cdp) === pageName, `${pageName} ${action} should remain local instead of opening an integration`);
  }
  const intents = await cdp.evaluate('window.__storeIntents');
  check(
    JSON.stringify(intents.map((item) => item.payload)) === JSON.stringify([
      { storeId, action: 'phone' },
      { storeId, action: 'navigation' },
      { storeId, action: 'select' },
    ]),
    `${pageName} actions should call store.intent with explicit action/store payloads (got ${JSON.stringify(intents)})`,
  );
}

async function checkLocalIntegrationSurface(cdp, pageName) {
  const surface = await cdp.evaluate(`(() => ({
    outboundHrefs: Array.from(document.querySelectorAll('a[href]'))
      .map((node) => node.getAttribute('href'))
      .filter((href) => /^(?:https?:|tel:|geo:)|maps?(?:[.:/]|$)/i.test(href)),
    outboundResources: performance.getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((url) => /^(?:https?:|tel:|geo:)/i.test(url)),
  }))()`);
  check(
    surface.outboundHrefs.length === 0 && surface.outboundResources.length === 0,
    `${pageName} should expose no tel/network/map integration (got ${JSON.stringify(surface)})`,
  );
}

async function seedBoundReferral(cdp) {
  return cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND'].forEach((stage) => store.advance(stage));
    return store.getState().referral;
  })()`);
}

async function dashboardEvidenceModel(cdp) {
  return cdp.evaluate(`(() => ({
    records: Array.from(document.querySelectorAll('[data-evidence-referral-id]')).map((row) => ({
      referralId: row.dataset.evidenceReferralId,
      currentStage: row.dataset.currentStage,
      appointment: row.querySelector('[data-appointment]')?.textContent.trim(),
      arrival: row.querySelector('[data-arrival]')?.textContent.trim(),
      test: row.querySelector('[data-test]')?.textContent.trim(),
      purchase: row.querySelector('[data-purchase]')?.textContent.trim(),
    })),
    metrics: Object.fromEntries(Array.from(document.querySelectorAll('[data-dashboard-kpi]')).map((node) => [node.dataset.dashboardKpi, node.textContent.trim()])),
    renderedText: document.body.innerText,
  }))()`);
}

function assertBoundOnlyEvidence(model, surface) {
  assert.deepEqual(model.records.map((record) => [record.referralId, record.currentStage]), [['REF-DEMO-001', 'BOUND']], `${surface} must bind the one DemoStore referral at BOUND`);
  assert.deepEqual(model.metrics, { referral: '1', appointment: '0', arrival: '0', test: '0', purchase: '0' }, `${surface} must derive the five cumulative referral metrics from BOUND state`);
  assert.deepEqual(model.records.map((record) => [record.appointment, record.arrival, record.test, record.purchase]), [['未提交', '待进店', '待测听', '待购机']], `${surface} must keep appointment and downstream stages pending at BOUND`);
  assert.doesNotMatch(model.renderedText, /预约已提交|已到店|PURCHASED|ISSUED|\\+500/, `${surface} must not claim an appointment, arrival, purchase, issued reward, or +500 points`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  await navigateWithIdentity(cdp, 'home.html', 'member');
  check(await currentFile(cdp) === 'home.html', 'home should load');
  const homeText = await bodyText(cdp);
  check(await visible(cdp, '[data-home-service-card]'), 'home should render the store-led service card');
  check(homeText.includes('联系门店') && homeText.includes('安排服务'), 'home should lead service intent to stores');
  check(!/下一次预约|下一次服务|预约提醒|预约时间/.test(homeText), 'home should not expose appointment data');
  await cdp.clickAndWaitForFile('.tabbar .tab:last-child', 'me.html');
  check(!(await cdp.evaluate(`Boolean(document.querySelector('[data-products-entry]'))`)), 'me should remove the products entry');
  check(await visible(cdp, '.modules [data-referral-progress-entry]'), 'me should expose My Recommendations in the primary grid');
  check(await visible(cdp, '[data-me-orders][data-member-private="orders"]'), 'member should see private order content');
  await navigateWithIdentity(cdp, 'me.html', 'member');
  await cdp.clickAndWaitForFile('[data-personal-module="points"]', 'points.html');

  await navigateWithIdentity(cdp, 'home.html', 'member');
  await cdp.clickAndWaitForFile('[data-nav="r1.html"]', 'r1.html');
  await cdp.clickAndWaitForFile('[data-nav="r2.html"]', 'r2.html');
  check(await visible(cdp, '[data-referral-poster]'), 'R1 -> R2 should render the invitation poster');
  await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
  await cdp.waitFor(`location.pathname.endsWith('/r3.html') && location.search === '?invitee=1'`, 'R2 direct invitee route');
  const r3Text = await bodyText(cdp);
  check(r3Text.includes('王阿姨'), 'R3 should show 王阿姨 mock referral context');
  check(/手机号|听力检查/.test(r3Text), 'R3 should show invitee verification and hearing-service copy');
  await cdp.click('[data-referral-verify]');
  await cdp.waitFor(`AmplifonDemoStore.getState().identity.mode === 'INVITEE' && AmplifonDemoStore.getState().identity.bindingStatus === 'BOUND' && AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'invitee remains bound outside member mode');
  await cdp.clickAndWaitForFile('[data-referral-store-entry]', 'stores.html');
  check((await bodyText(cdp)).includes('选择服务门店'), 'bound invitee should continue to the referral store selection context');
  await cdp.clickAndWaitForFile('[data-store-card][data-store-id="STORE-XUHUI-001"] [data-store-action="select"]', 'appointment.html');
  check((await cdp.evaluate(`AmplifonDemoStore.getState().referral.currentStage`)) === 'BOUND', 'arriving at the appointment entry must retain the BOUND referral stage');
  check((await bodyText(cdp)).includes('本次原型演示到预约页面'), 'appointment entry should state the no-submit boundary');
  check((await cdp.evaluate(`AmplifonDemoStore.getState().appointments`)) === undefined, 'appointment entry must not create an appointment object');

  await navigateWithIdentity(cdp, 'r4.html', 'member');
  const progressText = await bodyText(cdp);
  check(progressText.includes('李叔叔 · 已购机') && progressText.includes('+30,000') && progressText.includes('周阿姨 · 已测听') && progressText.includes('陈伯伯 · 已绑定'), 'R4 should show exactly the selected three-card reference content');
  check(!/历史演示|生产数据与到账状态|奖励规则/.test(progressText), 'R4 should not add annotations beyond the selected reference');

  await cdp.navigate('stores.html', MOBILE_390);
  const storesText = await bodyText(cdp);
  check(storesText.includes('地图、城市与距离均为演示数据'), 'stores should disclose demo map/city/distance data');
  check(await visible(cdp, 'img[src="../assets/figma-section1/store-map.svg"]'), 'stores should render the semantic store map asset');
  await cdp.click('[data-city-option="shanghai"]');
  await cdp.click('[data-city-option="suzhou"]');
  check((await bodyText(cdp)).includes('演示：苏州工业园门店'), 'city filtering should change the local store display');
  await cdp.click('[data-city-option="suzhou"]');
  await cdp.click('[data-city-option="shanghai"]');
  await cdp.click('[data-distance-sort]');
  const sortedStoreIds = await cdp.evaluate("Array.from(document.querySelectorAll('[data-store-card]:not([hidden])')).map(node => node.dataset.storeId)");
  check(sortedStoreIds[0] === 'STORE-PD-003', `distance sorting should alter the display to far-first (got ${JSON.stringify(sortedStoreIds)})`);
  const normalStoreStage = await cdp.evaluate('window.AmplifonDemoStore.getState().referral.currentStage');
  await beginStoreIntentCapture(cdp);
  await exerciseStoreActions(cdp, '[data-store-card][data-store-id="STORE-XUHUI-001"]', 'STORE-XUHUI-001', 'stores.html');
  check((await cdp.evaluate('window.AmplifonDemoStore.getState().referral.currentStage')) === normalStoreStage,
    'ordinary store actions should not advance the referral stage');
  await checkNoNewContextRequests(cdp, 'stores.html');
  await checkLocalIntegrationSurface(cdp, 'stores.html');
  await cdp.clickAndWaitForFile('a[href="store-detail.html?store=STORE-XUHUI-001"]', 'store-detail.html');
  check((await bodyText(cdp)).includes('演示：徐汇门店'), 'stores -> detail should preserve selected store mock context');
  check((await bodyText(cdp)).includes('本期不新增预约；如需安排服务，请直接联系门店'), 'store detail should show the exact no-appointment boundary');
  const appointmentControls = await cdp.evaluate(`Array.from(document.querySelectorAll('a,button,input,select,textarea,[role="button"]'))
    .map((node) => ({ text: node.textContent.trim(), action: node.dataset.action || node.dataset.storeAction || '', href: node.getAttribute('href') || '' }))
    .filter((control) => /预约|appointment|(?:^|[-_.])(create|confirm|sync)(?:$|[-_.])/i.test(control.text + ' ' + control.action + ' ' + control.href))`);
  check(appointmentControls.length === 0, `store detail should expose no appointment create/confirm/sync control (got ${JSON.stringify(appointmentControls)})`);
  await beginStoreIntentCapture(cdp);
  await exerciseStoreActions(cdp, '[data-store-detail]', 'STORE-XUHUI-001', 'store-detail.html');
  await checkNoNewContextRequests(cdp, 'store-detail.html');
  await checkLocalIntegrationSurface(cdp, 'store-detail.html');

  await navigateWithIdentity(cdp, 'mall.html', 'member');
  await cdp.clickAndWaitForFile('a.item[href="mall-product.html"]', 'mall-product.html');
  await cdp.clickAndWaitForFile('a.primary[href="mall-confirm.html"]', 'mall-confirm.html');
  await cdp.clickAndWaitForFile('a[href="mall-address.html"]', 'mall-address.html');
  check((await bodyText(cdp)).includes('演示：上海市 徐汇区'), 'mall confirm -> address should render demo address');
  await cdp.clickAndWaitForFile('a[href="mall-confirm.html"]', 'mall-confirm.html');
  await cdp.click('[data-confirm]');
  await cdp.waitFor("document.querySelector('[data-result]')?.classList.contains('on')", 'redemption result');
  check((await bodyText(cdp)).includes('兑换申请已记录（演示）'), 'mall redemption should render recorded demo result');
  const redemptionBalance = await cdp.evaluate(`({
    before: document.querySelector('[data-before]')?.textContent.trim(),
    after: document.querySelector('[data-after]')?.textContent.trim(),
  })`);
  check(
    redemptionBalance.before === '2,680' && redemptionBalance.after === '1,480',
    `mall redemption should preserve the before/after balance (got ${JSON.stringify(redemptionBalance)})`,
  );

  await cdp.navigate('me.html', MOBILE_390);
  await cdp.click('[data-personal-module="appointments"]');
  check(await visible(cdp, '[data-support-dialog]'), 'fallback-only module should open support dialog');
  check((await bodyText(cdp)).includes('延保服务'), 'support dialog should preserve the Section 1 fallback context');
  await cdp.click('[data-support-action="phone"]');
  await cdp.waitFor("document.body.innerText.includes('正式号码及服务时间由业务与 IT 确认')", 'support fallback toast');
  check(!/tel:/i.test(await cdp.evaluate('document.documentElement.outerHTML')), 'support fallback must not introduce a tel: integration');

  await navigateWithIdentity(cdp, 'service.html', 'member');
  check(await visible(cdp, '[data-hearing-entry]'), 'service should retain the hearing entry');
  check(!(await cdp.evaluate(`Boolean(document.querySelector('[data-products-entry]'))`)), 'service should remove the products entry');
  check(await visible(cdp, '[data-store-entry]'), 'service should retain the store entry');

  await cdp.clickAndWaitForFile('[data-hearing-entry]', 'hearing-test.html');
  const hearingIntro = await bodyText(cdp);
  check(hearingIntro.includes('3 题') && hearingIntro.includes('约 1 分钟'), 'hearing test should disclose exactly three local questions and duration');
  await cdp.click('[data-hearing-start]');
  const expectedQuestions = [
    '在安静环境中，您是否常需要别人重复？',
    '看电视时，音量是否常被家人认为偏大？',
    '多人交谈时，您是否较难听清？',
  ];
  for (const [index, question] of expectedQuestions.entries()) {
    check((await bodyText(cdp)).includes(question), `hearing question ${index + 1} should match the approved local flow`);
    await cdp.click('[data-hearing-answer="2"]');
  }
  const hearingResult = await bodyText(cdp);
  check(hearingResult.includes('仅供听力健康参考，不构成医学诊断'), 'hearing result should be explicitly non-diagnostic');
  check(await visible(cdp, '[data-hearing-result] a[href="stores.html"]'), 'hearing result should offer stores');
  check(await visible(cdp, '[data-hearing-support]'), 'hearing result should offer 400 support');
  const hearingEvents = await cdp.evaluate("window.AmplifonAnalytics.getEvents().filter(event => ['hearing_test_start', 'hearing_test_complete'].includes(event.eventName))");
  const hearingStart = hearingEvents.find((event) => event.eventName === 'hearing_test_start');
  const hearingComplete = hearingEvents.find((event) => event.eventName === 'hearing_test_complete');
  check(
    hearingEvents.length === 2
      && hearingStart?.localOnly === true
      && hearingStart?.questionCount === 3
      && hearingComplete?.localOnly === true
      && hearingComplete?.questionCount === 3
      && hearingComplete?.score === 6,
    `hearing start/complete should record local-only three-question analytics (got ${JSON.stringify(hearingEvents)})`,
  );

  await cdp.navigate('products.html', MOBILE_390);
  check(await visible(cdp, 'img[src="../assets/figma-section1/product-card.png"]'), 'products should render the semantic product card asset');
  check(await visible(cdp, '[data-product-id="PRODUCT-DEMO-001"]'), 'products should expose the product ID contract');
  await cdp.clickAndWaitForFile('a[href="product-detail.html"]', 'product-detail.html');
  const productText = await bodyText(cdp);
  check(productText.includes('建议本月做一次清洁保养'), 'product detail should show the approved maintenance recommendation');
  const productFields = await cdp.evaluate("Object.fromEntries(Array.from(document.querySelectorAll('[data-product-field]')).map((node) => [node.dataset.productField, node.textContent.trim()]))");
  check(
    JSON.stringify(productFields) === JSON.stringify({
      model: '待 IT 接口确认',
      serial: 'SN-****-8826',
      warranty: '待 IT 接口确认',
      store: '演示：徐汇门店',
    }),
    `product fields should separate approved demo values from IT placeholders (got ${JSON.stringify(productFields)})`,
  );
  check(await visible(cdp, 'img[src="../assets/figma-section1/product-device.png"]'), 'product detail should render the semantic device asset');
  check(await visible(cdp, '[data-service-recommendation] a[href="store-detail.html"]'), 'maintenance recommendation should contact the fitting store');
  await cdp.clickAndWaitForFile('[data-service-recommendation] a[href="store-detail.html"]', 'store-detail.html');

  await navigateWithIdentity(cdp, 'code.html', 'member');
  check(await visible(cdp, '[data-member-qr]'), 'member code should expose the demo QR');

  await navigateWithIdentity(cdp, 'benefits.html', 'member');
  check(await visible(cdp, '[data-loyalty-summary]'), 'benefits should expose the Section 1 loyalty summary');
  check(await visible(cdp, '[data-demo-balance]'), 'benefits should expose the data-driven points balance');

  await seedBoundReferral(cdp);
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  assertBoundOnlyEvidence(await dashboardEvidenceModel(cdp), 'HQ dashboard');
  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const storeDashboard = await cdp.evaluate(`(() => {
    const root = document.querySelector('[data-dashboard-root]');
    const evidence = document.querySelector('[data-evidence-referral-id="REF-DEMO-001"]');
    return {
      scope: root?.dataset.permissionScope,
      node: root?.dataset.currentNode,
      hierarchyControls: document.querySelectorAll('[data-org-level]').length,
      referralId: evidence?.querySelector('[data-referral-id]')?.textContent.trim(),
    };
  })()`);
  check(
    JSON.stringify(storeDashboard) === JSON.stringify({ scope: 'store', node: 'STORE-XUHUI-001', hierarchyControls: 0, referralId: 'REF-DEMO-001' }),
    `store dashboard must bind the same local referral record without HQ controls (got ${JSON.stringify(storeDashboard)})`,
  );
  assertBoundOnlyEvidence(await dashboardEvidenceModel(cdp), 'Store dashboard');
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Business runtime violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS runtime store-led home -> me and R1 -> R2 direct WeChat share');
console.log('PASS runtime member Me -> R4 progress and invitee R2 -> R3 -> referral store routes stay separated');
console.log('PASS runtime stores -> detail and mall -> product -> confirm -> address -> redemption result');
console.log('PASS runtime customer-service fallback remains demo-only (no tel:/backend integration)');
console.log('PASS runtime stable service, QR, tier, and balance selectors');
console.log('PASS runtime member can use private products, points, and order entries');
console.log('PASS runtime hearing completion analytics, store.intent actions, and maintenance -> store journey');
console.log('PASS runtime store actions make zero new-context calls and request zero external targets');
console.log('PASS HQ/store dashboards reuse BOUND-only DemoStore evidence and Store remains authorization-locked');
