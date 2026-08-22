import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DESKTOP_1440, MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const channels = ['WECHAT_FRIEND', 'MOMENTS_POSTER', 'SAVE_POSTER', 'COPY_CODE'];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function state(cdp) {
  return cdp.evaluate('JSON.parse(JSON.stringify(window.AmplifonDemoStore.getState()))');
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

async function text(cdp, selector) {
  return cdp.evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent.trim() || ''`);
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  const preFixV2 = {
    schemaVersion: 2,
    identity: {
      mode: 'MEMBER', wechatNickname: '爱听戏的王阿姨', crmCustomerName: '王秀兰',
      displaySalutation: '王阿姨', bindingStatus: 'BOUND', referralInviterId: null,
    },
    member: { memberId: 'MEM-WANG-001', tierCode: 'GOLD', tierLabel: '金卡会员', homeStoreId: 'STORE-XUHUI-001' },
    points: {
      availableBalance: 1760, pendingAmount: 7500,
      transactions: [{ transactionId: 'POINTS-DEMO-001', type: 'earn', points: 500, reason: 'referral_reward', referralId: 'REF-DEMO-001', at: 1724200000000 }],
    },
    referral: {
      referralId: 'REF-DEMO-001', inviterMemberId: 'MEM-WANG-001', inviteeLeadId: 'LEAD-DEMO-001',
      currentStage: 'PURCHASED', stages: [], rewardStatus: 'ISSUED',
    },
    analytics: { events: [] }, shareEvents: [],
  };
  await cdp.navigate('r4.html', MOBILE_390);
  await cdp.evaluate(`localStorage.setItem('amplifon-demo-state-v2', ${JSON.stringify(JSON.stringify(preFixV2))})`);
  await cdp.navigate('r4.html', MOBILE_390);
  await cdp.waitFor(`window.AmplifonDemoStore.getState().points.transactions[0]?.type === 'referral_reward'`, 'legacy v2 referral reward normalization');
  const normalizedLegacy = await state(cdp);
  const normalizedTransaction = normalizedLegacy.points.transactions[0];
  check(normalizedLegacy.points.availableBalance === 1760 && normalizedLegacy.points.transactions.length === 1, 'legacy v2 normalization must preserve balance and one existing reward transaction');
  check(normalizedTransaction.rewardId === 'REWARD-DEMO-001' && normalizedTransaction.orderId === null && normalizedTransaction.inviterMemberId === 'MEM-WANG-001' && normalizedTransaction.inviteeLeadId === 'LEAD-DEMO-001' && normalizedTransaction.points === 500, 'legacy v2 normalization must complete the canonical reward fields');
  check(await cdp.evaluate(`JSON.parse(localStorage.getItem('amplifon-demo-state-v2')).points.transactions[0].type === 'referral_reward'`), 'legacy v2 normalization must immediately persist the canonical transaction type');
  await cdp.navigate('points.html', MOBILE_390);
  await cdp.waitFor(`document.body.innerText.includes('REF-DEMO-001')`, 'legacy member points reward row');
  check((await cdp.evaluate('document.body.innerText')).includes('推荐有礼奖励'), 'legacy v2 reward must render as a referral reward in Points');
  await cdp.navigate('rewards.html', DESKTOP_1440);
  await cdp.waitFor(`document.body.innerText.includes('REF-DEMO-001')`, 'legacy PC rewards record');
  check((await cdp.evaluate('document.body.innerText')).includes('REWARD-DEMO-001'), 'legacy v2 reward must render as the same PC Rewards record');
  await cdp.evaluate(`window.AmplifonDemoStore.issueReferralReward(500)`);
  const repeatedLegacy = await state(cdp);
  check(repeatedLegacy.points.availableBalance === 1760 && repeatedLegacy.points.transactions.length === 1, 'repeating a migrated legacy reward must not add points or a second transaction');

  await cdp.navigate('r2.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER');`);
  await cdp.waitFor(`Boolean(window.AmplifonReferralDemo?.shareReferral)`, 'referral share runtime');
  check(await text(cdp, '[data-poster-name]') === '王阿姨', 'poster must use the inviter display salutation 王阿姨');
  check(
    (await state(cdp)).identity.crmCustomerName !== '王阿姨',
    'poster display salutation must not overwrite CRM customerName',
  );
  await cdp.click('[data-action="share"]');
  check(
    await cdp.evaluate(`document.activeElement?.dataset.shareChannel === 'WECHAT_FRIEND'`),
    'share dialog must move focus to its first share action',
  );
  await cdp.evaluate('new Promise((resolve) => setTimeout(resolve, 2600))');
  await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', 'r2-share-modal-390x844.png'));
  for (let index = 0; index < 4; index += 1) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  }
  check(await cdp.evaluate(`document.activeElement?.matches('[data-share-close]')`), 'Tab must reach the final dialog action');
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  check(await cdp.evaluate(`document.activeElement?.dataset.shareChannel === 'WECHAT_FRIEND'`), 'Tab from final dialog action must wrap to first action');
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 });
  check(await cdp.evaluate(`document.activeElement?.matches('[data-share-close]')`), 'Shift+Tab from first dialog action must wrap to final action');
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.waitFor(`document.querySelector('[data-share-sheet]')?.hidden === true`, 'Escape dialog close');
  check(await cdp.evaluate(`document.activeElement === document.querySelector('[data-action="share"]')`), 'Escape close must restore focus to the share trigger');

  for (const channel of channels) {
    await cdp.click('[data-action="share"]');
    check(await visible(cdp, '[data-share-sheet]'), `${channel} should be available from the local share dialog`);
    await cdp.click(`[data-share-channel="${channel}"]`);
    await cdp.waitFor(`window.AmplifonAnalytics.getEvents().some((event) => event.eventName === 'share_click' && event.channel === ${JSON.stringify(channel)})`, `${channel} share event`);
  }
  const shared = await state(cdp);
  check(shared.referral.referralId === 'REF-DEMO-001', 'sharing must preserve the canonical referral ID');
  check(shared.referral.currentStage === 'SHARED', 'any share should advance the referral to SHARED');
  check(await visible(cdp, '[data-share-progress]'), 'sharing must reveal a direct invitation progress action');
  check(await text(cdp, '[data-share-progress]') === '查看邀请进度', 'post-share progress action should use the approved customer-facing label');
  check(await cdp.evaluate(`(() => {
    const action = document.querySelector('[data-share-progress]')?.getBoundingClientRect();
    const overlays = Array.from(document.body.children).filter((node) => {
      const style = getComputedStyle(node);
      return node !== document.querySelector('[data-share-sheet]') && style.position === 'fixed' && Number(style.opacity) > 0;
    }).map((node) => node.getBoundingClientRect());
    return !action || overlays.every((toast) => action.right <= toast.left || toast.right <= action.left || action.bottom <= toast.top || toast.bottom <= action.top);
  })()`), 'post-share feedback must not obscure the invitation progress action');
  await cdp.clickAndWaitForFile('[data-share-progress]', 'r4.html');
  check(await visible(cdp, '[data-referral-progress]'), 'post-share progress action must open member-owned R4 progress');

  await cdp.navigate('r1.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.setIdentity('MEMBER')`);
  check(await visible(cdp, '[data-referral-progress-entry]'), 'R1 must expose a visible member progress entry');
  check((await text(cdp, '[data-referral-progress-entry]')).includes('我的邀请进度'), 'R1 progress entry should use the approved label');
  check(await cdp.evaluate(`Boolean(document.querySelector('[data-referral-progress-entry]')?.closest('.cta'))`), 'R1 progress entry must form a dual-CTA group directly with the poster action');

  await cdp.navigate('me.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.setIdentity('MEMBER')`);
  check(await visible(cdp, '[data-referral-progress-entry]'), 'member profile must expose a persistent referral progress entry');
  check((await text(cdp, '[data-referral-progress-entry]')).includes('我的推荐'), 'member profile progress entry should be named 我的推荐');
  await cdp.clickAndWaitForFile('[data-referral-progress-entry]', 'r4.html');
  check(await visible(cdp, '[data-referral-progress]'), 'profile referral entry must open member-owned R4 progress');
  await cdp.navigate('me.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.setIdentity('GUEST')`);
  check(!(await visible(cdp, '[data-referral-progress-entry]')), 'guest profile must not expose the member referral progress entry');

  await cdp.send('Page.navigate', { url: pathToFileURL(path.join(root, 'screens', 'r3.html')).href + '?invitee=1' });
  await cdp.waitFor(`location.pathname.endsWith('/r3.html') && location.search === '?invitee=1'`, 'invitee referral landing route');
  await cdp.waitFor(`window.AmplifonDemoStore?.getState().identity.mode === 'INVITEE'`, 'invitee identity state');
  check((await state(cdp)).identity.mode === 'INVITEE', 'invitee landing must keep the recipient out of member-private mode');
  check(await text(cdp, '[data-invitee-name]') === '李伯伯', 'invitee landing must identify the recipient as 李伯伯');
  check(await text(cdp, '[data-invitee-nickname]') === '上善若水', 'invitee landing must retain the WeChat nickname 上善若水');
  check(await cdp.evaluate(`document.querySelectorAll('[data-referral-verify]').length === 1 && !Array.from(document.querySelectorAll('div')).some((node) => node.textContent.trim() === '手机号一键授权 · 接受邀请')`), 'R3 must expose one non-duplicated, real verification CTA');
  await cdp.click('[data-referral-verify]');
  check((await text(cdp, '[data-referral-feedback]')).includes('联系门店'), 'invalid phone verification should remain local and offer store contact');
  await cdp.evaluate(`document.querySelector('[data-referral-phone]').value = '8826';`);
  await cdp.click('[data-referral-verify]');
  await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'local invitee bind');
  const bound = await state(cdp);
  check(bound.identity.mode === 'INVITEE' && bound.identity.bindingStatus === 'BOUND', 'binding must not expose inviter member data to invitee');
  check(bound.referral.inviteeLeadId === 'LEAD-DEMO-001', 'bind must use the canonical invitee lead ID');
  check(bound.referral.stages.map((entry) => entry.stage).join(',') === 'SHARED,VIEWED,AUTHORIZED,BOUND', 'invitee stages must be ordered and retained');
  await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', 'r3-invitee-bound-390x844.png'));
  check(!(await cdp.evaluate(`Array.from(document.querySelectorAll('a[href],[data-nav]')).some((node) => (node.getAttribute('href') || node.dataset.nav || '').split('?')[0].endsWith('r4.html'))`)), 'bound invitee must have no route to member-owned R4');
  await cdp.clickAndWaitForFile('[data-invitee-completion] a[href="hearing-test.html"]', 'hearing-test.html');
  check((await state(cdp)).identity.mode === 'INVITEE', 'local invitee completion must retain INVITEE mode');
  await cdp.navigate('points.html', MOBILE_390);
  check((await cdp.evaluate('document.body.innerText')).includes('请先验证会员身份'), 'invitee points route must remain private before member switch');
  check(!(await cdp.evaluate('document.body.innerText')).includes('REF-DEMO-001'), 'invitee points route must not disclose inviter reward relationship details');

  await cdp.send('Page.navigate', { url: pathToFileURL(path.join(root, 'screens', 'r4.html')).href + '?identity=member' });
  await cdp.waitFor(`document.body?.dataset.identityMode === 'member'`, 'explicit member R4 route');
  check(await visible(cdp, '[data-referral-progress]'), 'R4 must render the current referral progress');
  await cdp.click('[data-referral-advance]');
  await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'ARRIVED'`, 'arrival progression');
  await cdp.click('[data-referral-advance]');
  await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'TESTED'`, 'hearing progression');
  await cdp.click('[data-referral-advance]');
  await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'PURCHASED'`, 'purchase progression');
  const rewarded = await state(cdp);
  check(rewarded.referral.rewardStatus === 'ISSUED', 'purchase must issue the local reward');
  check(rewarded.points.transactions.filter((entry) => entry.referralId === 'REF-DEMO-001' && entry.reason === 'referral_reward').length === 1, 'reward must enter the shared points ledger exactly once');
  await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', 'r4-rewarded-390x844.png'));
  const balanceAfterReward = rewarded.points.availableBalance;
  await cdp.click('[data-referral-advance]');
  const repeated = await state(cdp);
  check(repeated.points.availableBalance === balanceAfterReward, 'repeated progression must not issue reward twice');
  check(repeated.referral.referralId === 'REF-DEMO-001' && repeated.referral.inviterMemberId === 'MEM-WANG-001', 'R4 must retain canonical referral relationship IDs');
  await cdp.navigate('points.html', MOBILE_390);
  await cdp.waitFor(`document.body.innerText.includes('REF-DEMO-001')`, 'member points referral ledger rendering');
  const memberPointsText = await cdp.evaluate('document.body.innerText');
  check(memberPointsText.includes('推荐有礼奖励') && memberPointsText.includes('+500') && memberPointsText.includes('REWARD-DEMO-001') && !memberPointsText.includes('兑换助听器电子干燥盒'), 'member ledger must render the referral reward type, amount, reward ID, and not a dry-box redemption');
  await cdp.navigate('rewards.html', DESKTOP_1440);
  await cdp.waitFor(`document.body.innerText.includes('REF-DEMO-001')`, 'PC rewards referral record');
  const rewardsText = await cdp.evaluate('document.body.innerText');
  check(rewardsText.includes('+500') && rewardsText.includes('REF-DEMO-001') && rewardsText.includes('REWARD-DEMO-001') && rewardsText.includes('POINTS-DEMO-001'), 'PC rewards must consume the same reward, transaction, and relationship IDs');
  await cdp.navigate('analytics.html', DESKTOP_1440);
  await cdp.waitFor(`document.body.innerText.includes('SAVE_POSTER')`, 'PC analytics canonical channel labels');
  const analyticsText = await cdp.evaluate('document.body.innerText');
  for (const channel of channels) check(analyticsText.includes(channel) && analyticsText.includes('1'), `PC analytics must count ${channel}`);
  check(/分享\s*4/.test(analyticsText), 'PC analytics share KPI must count all four share actions');
  await cdp.navigate('r4.html', MOBILE_390);
  const refreshed = await state(cdp);
  check(refreshed.points.availableBalance === balanceAfterReward, 'refresh must retain the single reward without replaying it');
  check(refreshed.points.transactions.filter((entry) => entry.referralId === 'REF-DEMO-001' && entry.reason === 'referral_reward').length === 1, 'refresh must retain exactly one referral reward transaction');
  const externalSurface = await cdp.evaluate(`({
    hrefs: Array.from(document.querySelectorAll('a[href]')).map((node) => node.getAttribute('href')).filter((href) => /^(?:https?:|tel:|geo:)/i.test(href || '')),
    resources: performance.getEntriesByType('resource').map((entry) => entry.name).filter((name) => /^https?:/i.test(name)),
  })`);
  check(externalSurface.hrefs.length === 0 && externalSurface.resources.length === 0, `referral flow must remain local-only (got ${JSON.stringify(externalSurface)})`);
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Referral runtime violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS four local-only share channels, poster identity boundary, and dialog flow');
console.log('PASS invitee binding remains isolated; explicit member progress issues one shared-ledger reward');
