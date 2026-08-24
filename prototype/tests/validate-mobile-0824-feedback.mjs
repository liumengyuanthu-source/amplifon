import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

async function visible(cdp, selector) {
  return cdp.evaluate(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    if (!node || node.hidden) return false;
    const style = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  })()`);
}

async function bodyText(cdp) {
  return cdp.evaluate(`document.body.innerText.replace(/\\s+/g, ' ').trim()`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');

  await cdp.navigate('r2.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER')`);
  await cdp.waitFor(`Boolean(window.AmplifonReferralDemo?.shareReferral)`, 'R2 demo runtime');
  check(!(await cdp.evaluate(`Boolean(document.querySelector('[data-invitee-demo-link]'))`)), 'R2 must not contain a simulator-only invitee transition control');
  check(!(await bodyText(cdp)).includes('模拟好友打开邀请'), 'R2 must not expose simulator transition copy');
  await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
  await cdp.waitFor(`location.pathname.endsWith('/r3.html') && location.search === '?invitee=1'`, 'direct share to invitee landing');
  check(await cdp.evaluate(`window.AmplifonDemoStore.getState().identity.mode === 'INVITEE'`), 'direct share must enter the invitee identity fixture');

  check(!(await cdp.evaluate(`Boolean(document.querySelector('.bell,[aria-label="通知"]'))`)), 'R3 must not expose a notification control');
  await cdp.click('[data-referral-verify]');
  await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'invitee binding');
  check(await visible(cdp, '[data-referral-store-entry]'), 'BOUND invitee must see the store-selection CTA');
  await cdp.clickAndWaitForFile('[data-referral-store-entry]', 'stores.html');
  check(await visible(cdp, '[data-recommended-store="STORE-XUHUI-001"]'), 'referral store list must identify the inviter home store as recommended');
  check((await bodyText(cdp)).includes('王阿姨服务门店'), 'recommended store must explain why it is recommended');
  check(await cdp.evaluate(`document.querySelector('[data-store-card="STORE-XUHUI-001"]')?.dataset.defaultRecommended === 'true'`), 'Xuhui must be the default recommended store');
  check(await visible(cdp, '[data-store-card="STORE-JA-002"] [data-store-action="select"]'), 'invitee must still be able to choose another store');
  await cdp.click('[data-store-card="STORE-XUHUI-001"] [data-store-action="select"]');
  await cdp.waitFor(`location.pathname.endsWith('/appointment.html') && new URLSearchParams(location.search).get('store') === 'STORE-XUHUI-001'`, 'recommended store appointment entry');
  check(await visible(cdp, '[data-appointment-entry]'), 'appointment entry must remain reachable');
  check((await bodyText(cdp)).includes('后续沿用现有门店预约流程'), 'appointment page must retain the no-submit boundary');

  await cdp.navigate('r4.html', MOBILE_390);
  await cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset(); store.setIdentity('MEMBER');
    for (const stage of ['SHARED','VIEWED','AUTHORIZED','BOUND']) store.advanceReferral(stage);
  })()`);
  await cdp.waitFor(`Boolean(window.AmplifonReferralDemo)`, 'R4 demo runtime');
  await cdp.waitFor(`document.querySelectorAll('[data-referral-record]').length === 1`, 'canonical referral progress record');
  const progress = await cdp.evaluate(`(() => ({
    canonical: document.querySelectorAll('[data-referral-record]').length,
    history: document.querySelectorAll('[data-referral-history-record][data-demo-record="history"]').length,
    summary: document.querySelector('[data-referral-summary-card]')?.innerText.replace(/\\s+/g, ' ') || '',
    current: document.querySelector('[data-referral-record]')?.innerText.replace(/\\s+/g, ' ') || '',
    historyText: Array.from(document.querySelectorAll('[data-referral-history-record]')).map((node) => node.innerText.replace(/\\s+/g, ' ')),
    rule: document.querySelector('[data-referral-reward-rule]')?.innerText.replace(/\\s+/g, ' ') || '',
  }))()`);
  check(progress.canonical === 1 && progress.history === 2, `R4 must render one canonical card plus two labelled history-demo cards (got ${JSON.stringify(progress)})`);
  check(progress.current.includes('李伯伯') && progress.current.includes('上善若水') && progress.current.includes('待测听'), `R4 canonical card must show the current BOUND truth (got ${progress.current})`);
  check(progress.historyText.every((text) => text.includes('历史演示')), `R4 history cards must be explicitly labelled as demo data (got ${JSON.stringify(progress.historyText)})`);
  check(progress.summary.includes('60,000') && progress.summary.includes('3') && progress.summary.includes('2') && progress.summary.includes('1'), `R4 summary must match the three-card demo set (got ${progress.summary})`);
  check(progress.rule.includes('+7,500') && progress.rule.includes('+45,000'), `R4 must retain the Gold reward-rule evidence (got ${progress.rule})`);

  await cdp.navigate('service.html', MOBILE_390);
  await cdp.waitFor(`Boolean(window.AmplifonDemoStore)`, 'Service demo runtime');
  const serviceText = await bodyText(cdp);
  check(!serviceText.includes('我的产品'), 'Service must remove the product row');
  check(!serviceText.includes('扫码异常'), 'Service must remove the scan-error note');

  await cdp.navigate('benefits.html', MOBILE_390);
  await cdp.waitFor(`document.body?.dataset.identityMode === 'member'`, 'Benefits member render');
  const benefitSurface = await cdp.evaluate(`(() => {
    const grid = document.querySelector('[data-benefit-grid]');
    return {
      text: grid?.innerText.replace(/\\s+/g, ' ') || '',
      actions: grid?.querySelectorAll('a,button,[role="button"]').length || 0,
      cards: grid?.querySelectorAll('.benefit-item').length || 0,
    };
  })()`);
  check(benefitSurface.cards === 3 && benefitSurface.actions === 0 && !benefitSurface.text.includes('去使用'), `Benefit entitlements must be display-only (got ${JSON.stringify(benefitSurface)})`);
  check(await visible(cdp, '[data-points-entry]'), 'Points summary must remain actionable');
  check(await visible(cdp, '[data-benefit-referral] a') && await visible(cdp, '[data-benefit-mall] a'), 'Referral and mall journeys must remain actionable');

  await cdp.navigate('me.html', MOBILE_390);
  await cdp.waitFor(`document.body?.dataset.identityMode === 'member'`, 'Me member render');
  const meSurface = await cdp.evaluate(`(() => ({
    productEntries: document.querySelectorAll('[data-products-entry],[data-personal-module="products"]').length,
    recommendations: document.querySelectorAll('.modules [data-referral-progress-entry][href="r4.html"]').length,
    nickname: document.querySelector('[data-wechat-nickname]')?.innerText || '',
    tier: document.querySelector('[data-tier-display="short"]')?.innerText || '',
  }))()`);
  check(meSurface.productEntries === 0, `Me must remove My Product (got ${JSON.stringify(meSurface)})`);
  check(meSurface.recommendations === 1, `Me must expose My Recommendations in the primary service grid (got ${JSON.stringify(meSurface)})`);
  check(meSurface.nickname === '爱听戏的王阿姨' && meSurface.tier === '金卡', `Me must preserve the approved nickname and short tier label (got ${JSON.stringify(meSurface)})`);
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `0824 mobile feedback violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS 0824 referral, store, service, benefits, and profile requirements');
