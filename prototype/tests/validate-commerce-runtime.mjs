import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const PRIVATE_FIXTURE_TEXT = ['王阿姨', '138****8826', '上海市 徐汇区', '***路 **号', '2,680'];
const PRIVATE_SELECTORS = [
  '[data-demo-balance]', '[data-pending-points]', '[data-address-recipient]', '[data-address-phone]',
  '[data-address-region]', '[data-address-detail]', '[data-before]', '[data-after]', '[data-points-ledger]',
];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function text(cdp, selector) {
  return cdp.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent.trim() || ''`);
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

async function navigateQuery(cdp, file, query) {
  await cdp.navigate(file, MOBILE_390);
  const url = pathToFileURL(path.join(root, 'screens', file)).href + query;
  await cdp.send('Page.navigate', { url });
  await cdp.waitFor(
    `location.pathname.endsWith(${JSON.stringify('/' + file)}) && location.search === ${JSON.stringify(query)} && Boolean(window.AmplifonFigmaState)`,
    `${file}${query} direct route`,
  );
  await cdp.waitFor(`document.documentElement.dataset.shellReady === 'true'`, `${file}${query} shell`);
}

async function resetAsMember(cdp, file = 'mall.html') {
  await cdp.navigate(file, MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER'); window.AmplifonFigmaState.renderCommerce();`);
}

async function state(cdp) {
  return cdp.evaluate(`JSON.parse(JSON.stringify(window.AmplifonDemoStore.getState()))`);
}

async function seedMemberOrder(cdp) {
  await resetAsMember(cdp, 'mall-confirm.html');
  await cdp.evaluate(`window.AmplifonDemoStore.redeemPoints('SKU-DRYBOX-001', 1);`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');

  await cdp.navigate('benefits.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER'); window.AmplifonFigmaState.renderIdentity(window.AmplifonDemoStore.getDisplayIdentity());`);
  check(await visible(cdp, '[data-points-entry]'), 'benefits should expose the 2,680-point summary as a real member action');
  await cdp.clickAndWaitForFile('[data-points-entry]', 'points.html');
  check(!/\+30,000|\+7,500|转介绍购机奖励（李叔叔）/.test(await cdp.evaluate('document.body.innerText')), 'BOUND demo should not expose invented referral rewards in points history');
  check(await visible(cdp, '[data-points-mall-entry]'), 'points details should expose the member mall continuation');
  await cdp.clickAndWaitForFile('[data-points-mall-entry]', 'mall.html');

  await resetAsMember(cdp);
  check(await text(cdp, '[data-demo-balance]') === '2,680', 'mall should show the 2,680 point member balance');
  await cdp.clickAndWaitForFile('[data-sku="SKU-DRYBOX-001"]', 'mall-product.html');
  check(await text(cdp, '[data-price]') === '1,200', 'product should show the canonical 1,200 point price');
  await cdp.clickAndWaitForFile('[data-redeem-entry]', 'mall-confirm.html');
  check(await text(cdp, '[data-price]') === '1,200', 'confirmation should retain the canonical 1,200 point price');
  check(await text(cdp, '[data-before]') === '2,680', 'confirmation should show the balance before redemption');
  check(await text(cdp, '[data-after]') === '1,480', 'confirmation should show the balance after redemption');
  check(await cdp.evaluate(`document.querySelector('[data-confirm]').disabled === false`), 'member confirmation should be natively enabled');

  await cdp.clickAndWaitForFile('[data-address-entry]', 'mall-address.html');
  const addressText = await cdp.evaluate('document.body.innerText');
  check(PRIVATE_FIXTURE_TEXT.slice(0, 4).every((item) => addressText.includes(item)), 'address should use the approved masked demo fixture');
  await cdp.clickAndWaitForFile('[data-save-address]', 'mall-confirm.html');

  await cdp.click('[data-confirm]');
  const duplicateAttempt = await cdp.evaluate(`window.AmplifonFigmaState.confirmRedemption()`);
  check(duplicateAttempt === null, `a second submission during the 160ms processing window must be rejected (got ${JSON.stringify(duplicateAttempt)})`);
  await cdp.waitFor(`document.querySelector('[data-result]')?.dataset.result === 'success'`, 'first redemption result');
  const completed = await state(cdp);
  check(completed.points.availableBalance === 1480, `successful redemption should leave 1,480 points (got ${completed.points.availableBalance})`);
  check(completed.mall.orders.length === 1 && completed.points.transactions.length === 1, 'rapid duplicate submission should create exactly one order and one transaction');
  check(
    completed.mall.orders[0]?.sku === 'SKU-DRYBOX-001'
      && completed.mall.orders[0]?.orderId === completed.points.transactions[0]?.orderId,
    `order and transaction should share the drybox SKU and order ID (got ${JSON.stringify({ order: completed.mall.orders[0], transaction: completed.points.transactions[0] })})`,
  );
  check(await visible(cdp, '[data-redemption-next]'), 'successful redemption should expose a clear continuation to My');
  await cdp.clickAndWaitForFile('[data-redemption-next]', 'me.html');
  check(await text(cdp, '[data-demo-balance]') === '1,480', 'My should show the post-redemption balance');
  check(await text(cdp, '[data-latest-order-id]') === 'ORDER-DEMO-001', 'My should expose the latest local redemption order ID');
  check((await text(cdp, '[data-latest-order-status]')).includes('已记录'), 'My should explain the latest local redemption state');
  await cdp.navigate('mall-confirm.html', MOBILE_390);
  check(await text(cdp, '[data-after]') === '1,480', 'refresh or return should retain the post-redemption balance');
  check(await cdp.evaluate(`document.querySelector('[data-result]')?.dataset.result === 'success'`), 'refresh or return should render the existing successful redemption');

  for (const identity of ['guest', 'invitee']) {
    await seedMemberOrder(cdp);
    for (const file of ['mall.html', 'mall-confirm.html', 'mall-address.html', 'points.html']) {
      await navigateQuery(cdp, file, `?identity=${identity}`);
      const bodyText = await cdp.evaluate('document.body.innerText');
      for (const selector of PRIVATE_SELECTORS) {
        check(!(await visible(cdp, selector)), `${identity} ${file} must not visibly render private selector ${selector}`);
      }
      for (const fixtureText of PRIVATE_FIXTURE_TEXT) {
        check(!bodyText.includes(fixtureText), `${identity} ${file} must not reveal member fixture text ${fixtureText}`);
      }
      check(bodyText.includes('验证会员身份'), `${identity} ${file} should show a deterministic member-verification state`);
      check(await visible(cdp, '[data-return-to-mall]'), `${identity} ${file} should offer a deterministic return action`);
      if (file === 'mall.html') check(await visible(cdp, '[data-sku="SKU-DRYBOX-001"]'), `${identity} mall should keep the public catalog visible`);
      if (file === 'mall-confirm.html') {
        check(await cdp.evaluate(`document.querySelector('[data-confirm]').disabled === true`), `${identity} confirmation must use native disabled=true`);
        check(await cdp.evaluate(`document.querySelector('[data-result]')?.dataset.result === 'unauthorized'`), `${identity} confirmation should show an unauthorized state instead of a saved order`);
      }
    }
    const unauthorized = await state(cdp);
    check(unauthorized.mall.orders.length === 1 && unauthorized.points.transactions.length === 1, `${identity} direct routes must not add to the pre-existing member order or transaction`);
  }

  await resetAsMember(cdp, 'mall-confirm.html');
  await navigateQuery(cdp, 'mall-confirm.html', '?identity=member&fixture=low-balance');
  check(await text(cdp, '[data-before]') === '60', 'low-balance fixture should render a controlled balance below the product price');
  await cdp.click('[data-confirm]');
  await cdp.waitFor(`document.querySelector('[data-result]')?.dataset.result === 'insufficient'`, 'low-balance UI result');
  const insufficient = await state(cdp);
  check(insufficient.mall.orders.length === 0 && insufficient.points.transactions.length === 0, 'low-balance UI confirmation must not create an order or transaction');
  await resetAsMember(cdp, 'mall.html');
  check(await text(cdp, '[data-demo-balance]') === '2,680', 'low-balance fixture must not contaminate the normal member fixture');
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Commerce runtime violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS commerce protects every direct guest/invitee route while preserving a public catalog');
console.log('PASS member redemption creates one linked order/transaction during rapid duplicate submission and remains replay-safe');
console.log('PASS controlled low-balance UI blocks redemption without contaminating the normal fixture');
