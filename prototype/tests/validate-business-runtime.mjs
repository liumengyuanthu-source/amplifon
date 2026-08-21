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
  await cdp.clickAndWaitForFile('a[href^="store-detail.html"]', 'store-detail.html');
  check((await bodyText(cdp)).includes('演示：徐汇门店'), 'stores -> detail should preserve selected store mock context');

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
