import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOBILE_390, launchBrowser } from './browser-harness.mjs';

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
  check(await visible(cdp, '[data-products-entry]'), 'me should retain the products entry');
  check(await visible(cdp, '[data-member-private="orders"]'), 'member should see private order content');
  await cdp.clickAndWaitForFile('[data-products-entry]', 'products.html');
  await navigateWithIdentity(cdp, 'me.html', 'member');
  await cdp.clickAndWaitForFile('[data-personal-module="points"]', 'points.html');

  await navigateWithIdentity(cdp, 'home.html', 'member');
  await cdp.clickAndWaitForFile('[data-nav="r1.html"]', 'r1.html');
  await cdp.clickAndWaitForFile('[data-nav="r2.html"]', 'r2.html');
  check(await visible(cdp, '[data-referral-poster]'), 'R1 -> R2 should render the invitation poster');
  await cdp.click('[data-action="share"]');
  check(await visible(cdp, '[data-share-sheet]'), 'R2 share action should open a visible share sheet');
  check((await bodyText(cdp)).includes('演示分享'), 'share sheet should disclose demo-only behavior');

  await cdp.navigate('r1.html', MOBILE_390);
  await cdp.clickAndWaitForFile('[data-nav="r3.html"]', 'r3.html');
  const r3Text = await bodyText(cdp);
  check(r3Text.includes('王阿姨'), 'R3 should show 王阿姨 mock referral context');
  check(/积分|奖励进度/.test(r3Text), 'R3 should show points or reward-progress mock copy');
  await cdp.clickAndWaitForFile('[data-nav="r4.html"]', 'r4.html');
  check(/积分|到账|奖励/.test(await bodyText(cdp)), 'R4 should show mock reward progress/results');
  await cdp.click('[data-remind-friend]');
  await cdp.waitFor(
    "document.querySelector('[data-remind-friend]')?.dataset.demoReminded === 'true'",
    'R4 reminder demo feedback',
  );
  check((await bodyText(cdp)).includes('已记录提醒（演示）'), 'R4 reminder should show explicit demo feedback');

  await cdp.navigate('stores.html', MOBILE_390);
  const storesText = await bodyText(cdp);
  check(storesText.includes('地图、城市与距离均为演示数据'), 'stores should disclose demo map/city/distance data');
  check(await visible(cdp, 'img[src="../assets/figma-section1/store-map.svg"]'), 'stores should render the semantic store map asset');
  await cdp.click('[data-city-option="suzhou"]');
  check((await bodyText(cdp)).includes('演示：苏州工业园门店'), 'city filtering should change the local store display');
  await cdp.click('[data-city-option="shanghai"]');
  await cdp.click('[data-distance-sort]');
  const sortedStoreIds = await cdp.evaluate("Array.from(document.querySelectorAll('[data-store-card]:not([hidden])')).map(node => node.dataset.storeId)");
  check(sortedStoreIds[0] === 'STORE-JA-002', `distance sorting should alter the display to far-first (got ${JSON.stringify(sortedStoreIds)})`);
  await cdp.evaluate(`(() => {
    const original = window.AmplifonMockApi.request;
    window.__storeIntents = [];
    window.AmplifonMockApi.request = function (name, payload, options) {
      if (name === 'store.intent') window.__storeIntents.push({ name, payload });
      return original.call(this, name, payload, Object.assign({}, options, { delay: 0 }));
    };
  })()`);
  for (const action of ['phone', 'navigation', 'select']) {
    await cdp.click(`[data-store-card][data-store-id="STORE-XH-001"] [data-store-action="${action}"]`);
    await cdp.waitFor(
      `document.querySelector('[data-store-feedback]')?.dataset.feedbackAction === ${JSON.stringify(action)}`,
      `stores ${action} demo feedback`,
    );
  }
  const storeIntents = await cdp.evaluate('window.__storeIntents');
  check(
    JSON.stringify(storeIntents.map((item) => item.payload)) === JSON.stringify([
      { storeId: 'STORE-XH-001', action: 'phone' },
      { storeId: 'STORE-XH-001', action: 'navigation' },
      { storeId: 'STORE-XH-001', action: 'select' },
    ]),
    `store actions should call store.intent with explicit action/store payloads (got ${JSON.stringify(storeIntents)})`,
  );
  await cdp.clickAndWaitForFile('a[href="store-detail.html?store=STORE-XH-001"]', 'store-detail.html');
  check((await bodyText(cdp)).includes('演示：徐汇门店'), 'stores -> detail should preserve selected store mock context');
  check((await bodyText(cdp)).includes('本期不新增预约；如需安排服务，请直接联系门店'), 'store detail should show the exact no-appointment boundary');

  await cdp.navigate('mall.html', MOBILE_390);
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
    redemptionBalance.before === '1,260' && redemptionBalance.after === '60',
    `mall redemption should preserve the before/after balance (got ${JSON.stringify(redemptionBalance)})`,
  );

  await cdp.navigate('me.html', MOBILE_390);
  await cdp.click('[data-personal-module="appointments"]');
  check(await visible(cdp, '[data-support-dialog]'), 'fallback-only module should open support dialog');
  check((await bodyText(cdp)).includes('我的预约'), 'support dialog should preserve fallback context');
  await cdp.click('[data-support-action="phone"]');
  await cdp.waitFor("document.body.innerText.includes('正式号码及服务时间由业务与 IT 确认')", 'support fallback toast');
  check(!/tel:/i.test(await cdp.evaluate('document.documentElement.outerHTML')), 'support fallback must not introduce a tel: integration');

  await navigateWithIdentity(cdp, 'service.html', 'member');
  check(await visible(cdp, '[data-hearing-entry]'), 'service should retain the hearing entry');
  check(await visible(cdp, '[data-products-entry]'), 'service should retain the products entry');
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
  const hearingEvents = await cdp.evaluate("window.AmplifonAnalytics.getEvents().filter(event => event.eventName === 'hearing_test_complete')");
  check(hearingEvents.length === 1 && hearingEvents[0].score === 6, `hearing completion should record one local analytics event (got ${JSON.stringify(hearingEvents)})`);

  await cdp.navigate('products.html', MOBILE_390);
  check(await visible(cdp, 'img[src="../assets/figma-section1/product-card.png"]'), 'products should render the semantic product card asset');
  check(await visible(cdp, '[data-product-id="PRODUCT-DEMO-001"]'), 'products should expose the product ID contract');
  await cdp.clickAndWaitForFile('a[href="product-detail.html"]', 'product-detail.html');
  const productText = await bodyText(cdp);
  check(productText.includes('建议本月做一次清洁保养'), 'product detail should show the approved maintenance recommendation');
  check(productText.includes('待 IT 接口确认'), 'unknown product fields should use the approved IT placeholder');
  check(await visible(cdp, 'img[src="../assets/figma-section1/product-device.png"]'), 'product detail should render the semantic device asset');
  check(await visible(cdp, '[data-service-recommendation] a[href="store-detail.html"]'), 'maintenance recommendation should contact the fitting store');

  await navigateWithIdentity(cdp, 'code.html', 'member');
  check(await visible(cdp, '[data-member-qr]'), 'member code should expose the demo QR');

  await navigateWithIdentity(cdp, 'benefits.html', 'member');
  check(await visible(cdp, '[data-tier-label]'), 'benefits should expose the data-driven tier');
  check(await visible(cdp, '[data-demo-balance]'), 'benefits should expose the data-driven points balance');
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Business runtime violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS runtime store-led home -> me and R1 -> R2 share sheet');
console.log('PASS runtime R1 -> R3 -> R4 with 王阿姨, points/reward, and reminder demo feedback');
console.log('PASS runtime stores -> detail and mall -> product -> confirm -> address -> redemption result');
console.log('PASS runtime customer-service fallback remains demo-only (no tel:/backend integration)');
console.log('PASS runtime stable service, QR, tier, and balance selectors');
console.log('PASS runtime member can use private products, points, and order entries');
console.log('PASS runtime hearing completion analytics, store.intent actions, and maintenance -> store journey');
