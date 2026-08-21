import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function text(cdp, selector) {
  return cdp.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent.trim() || ''`);
}

async function resetAsMember(cdp, file = 'mall.html') {
  await cdp.navigate(file, MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER'); window.AmplifonFigmaState?.renderCommerce?.();`);
}

async function state(cdp) {
  return cdp.evaluate(`JSON.parse(JSON.stringify(window.AmplifonDemoStore.getState()))`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');

  await resetAsMember(cdp);
  check(await text(cdp, '[data-demo-balance]') === '1,260', 'mall should show the 1,260 point member balance');
  await cdp.clickAndWaitForFile('[data-sku="SKU-DRYBOX-001"]', 'mall-product.html');
  check(await text(cdp, '[data-price]') === '1,200', 'product should show the canonical 1,200 point price');
  await cdp.clickAndWaitForFile('[data-redeem-entry]', 'mall-confirm.html');
  check(await text(cdp, '[data-price]') === '1,200', 'confirmation should retain the canonical 1,200 point price');
  check(await text(cdp, '[data-before]') === '1,260', 'confirmation should show the balance before redemption');
  check(await text(cdp, '[data-after]') === '60', 'confirmation should show the balance after redemption');
  check((await cdp.evaluate(`document.body.innerText`)).includes('本地演示'), 'confirmation should disclose the local-demo boundary');
  check((await cdp.evaluate(`document.body.innerText`)).includes('待 IT 接口对接'), 'confirmation should disclose the IT integration boundary');

  await cdp.clickAndWaitForFile('[data-address-entry]', 'mall-address.html');
  const addressText = await cdp.evaluate('document.body.innerText');
  check(addressText.includes('王阿姨') && addressText.includes('138****8826') && addressText.includes('上海市 徐汇区') && addressText.includes('***路 **号'), 'address should use the approved masked demo fixture');
  check(addressText.includes('本地演示') && addressText.includes('待 IT 接口对接'), 'address should mark the local/demo integration boundary');
  await cdp.clickAndWaitForFile('[data-save-address]', 'mall-confirm.html');

  await cdp.click('[data-confirm]');
  await cdp.waitFor(`document.querySelector('[data-result]')?.dataset.result === 'success'`, 'first redemption result');
  const completed = await state(cdp);
  check(completed.points.availableBalance === 60, `successful redemption should leave 60 points (got ${completed.points.availableBalance})`);
  check(completed.mall.orders.length === 1, `successful redemption should create exactly one order (got ${completed.mall.orders.length})`);
  check(completed.points.transactions.length === 1, `successful redemption should create exactly one points transaction (got ${completed.points.transactions.length})`);
  check(
    completed.mall.orders[0]?.sku === 'SKU-DRYBOX-001'
      && completed.mall.orders[0]?.orderId === completed.points.transactions[0]?.orderId,
    `order and transaction should share the drybox SKU and order ID (got ${JSON.stringify({ order: completed.mall.orders[0], transaction: completed.points.transactions[0] })})`,
  );
  check(await text(cdp, '[data-after]') === '60', 'result should show the committed 60-point balance');

  await cdp.evaluate(`document.querySelector('[data-confirm]').click();`);
  const replayed = await state(cdp);
  check(replayed.mall.orders.length === 1 && replayed.points.transactions.length === 1, 'second confirmation on the result page must not create a duplicate transaction');
  await cdp.navigate('mall-confirm.html', MOBILE_390);
  check(await text(cdp, '[data-after]') === '60', 'refresh or return should retain the post-redemption balance');
  check(await cdp.evaluate(`document.querySelector('[data-result]')?.dataset.result === 'success'`), 'refresh or return should render the existing successful redemption');
  const returned = await state(cdp);
  check(returned.mall.orders.length === 1 && returned.points.transactions.length === 1, 'refresh or return must not create a second order or transaction');

  await resetAsMember(cdp, 'mall-confirm.html');
  await cdp.evaluate(`window.AmplifonFigmaState.confirmRedemption(2);`);
  await cdp.waitFor(`document.querySelector('[data-result]')?.dataset.result === 'insufficient'`, 'insufficient-points result');
  const insufficient = await state(cdp);
  check(insufficient.mall.orders.length === 0 && insufficient.points.transactions.length === 0, 'insufficient redemption should not create an order or transaction');

  for (const identity of ['GUEST', 'INVITEE']) {
    await cdp.navigate('mall-confirm.html', MOBILE_390);
    await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity(${JSON.stringify(identity)}); window.AmplifonFigmaState.renderCommerce();`);
    check(await cdp.evaluate(`document.querySelector('[data-confirm]')?.getAttribute('aria-disabled') === 'true'`), `${identity.toLowerCase()} confirmation must be visibly unavailable`);
    await cdp.click('[data-confirm]');
    const unauthorized = await state(cdp);
    check(unauthorized.mall.orders.length === 0 && unauthorized.points.transactions.length === 0, `${identity.toLowerCase()} must not spend member points`);
    check(await cdp.evaluate(`document.querySelector('[data-result]')?.dataset.result === 'unauthorized'`), `${identity.toLowerCase()} should receive a member-verification result`);
  }
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Commerce runtime violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS commerce uses the canonical drybox, price, member balance, and masked address');
console.log('PASS redemption creates one linked order and points transaction, and is replay-safe');
console.log('PASS guest, invitee, and insufficient-point paths cannot create a redemption');
