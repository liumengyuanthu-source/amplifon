import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DESKTOP_1440, MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const channels = ['WECHAT_FRIEND', 'MOMENTS_POSTER', 'SAVE_POSTER', 'COPY_CODE'];
const r2Html = readFileSync(path.join(root, 'screens', 'r2.html'), 'utf8');
const r3Html = readFileSync(path.join(root, 'screens', 'r3.html'), 'utf8');
const r4Html = readFileSync(path.join(root, 'screens', 'r4.html'), 'utf8');
const referralRuntime = readFileSync(path.join(root, 'shared', 'referral-demo.js'), 'utf8');

assert.match(r2Html, /data-share-channel="WECHAT_FRIEND"[^>]*>[^<]*发给微信好友/);
assert.match(r2Html, /data-share-channel="MOMENTS_POSTER"[^>]*>[^<]*生成朋友圈海报/);
assert.match(r2Html, /data-share-channel="SAVE_POSTER"[^>]*>[^<]*保存到相册/);
assert.match(r2Html, /含报告解读[^<]*约 30 分钟/);
assert.doesNotMatch(r2Html, /无需设备|专属邀请|发送演示海报/);
assert.match(r3Html, /data-referral-bound-state[^>]*hidden/);
assert.match(r3Html, /data-referral-store-entry[^>]*href="stores\.html\?flow=referral&amp;invitee=LEAD-DEMO-001"/);
assert.doesNotMatch(r3Html, /hearing-test\.html|继续本地听力测试/);
assert.doesNotMatch(r4Html + referralRuntime, /data-referral-advance|推进演示阶段|advanceProgress/);
assert.doesNotMatch(referralRuntime, /NEXT_STAGE|AmplifonReferralDemo[^\n]*advanceReferral/);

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
  const r2Channels = channels.slice(0, 3);
  check(await cdp.evaluate(`Array.from(document.querySelectorAll('[data-share-channel]')).filter((node) => {
    const rect = node.getBoundingClientRect(); const style = getComputedStyle(node);
    return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height >= 44;
  }).map((node) => node.dataset.shareChannel).join(',') === ${JSON.stringify(r2Channels.join(','))}`), 'R2 must expose exactly three direct share actions with 44px tap targets');
  check(!(await cdp.evaluate(`Boolean(document.querySelector('[data-invitee-demo-link]'))`)), 'R2 must not expose a simulator-only invitee transition');
  check(!(await cdp.evaluate(`Boolean(document.querySelector('[data-share-sheet]'))`)), 'legacy R2 must not depend on the four-option share sheet');
  for (const channel of ['MOMENTS_POSTER', 'SAVE_POSTER']) {
    await cdp.click(`[data-share-channel="${channel}"]`);
    await cdp.waitFor(`window.AmplifonAnalytics.getEvents().some((event) => event.eventName === 'share_click' && event.channel === ${JSON.stringify(channel)})`, `${channel} share event`);
    check((await text(cdp, '[data-share-feedback]')).includes('已完成演示'), `${channel} should show concise demo feedback`);
  }
  await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
  await cdp.waitFor(`location.pathname.endsWith('/r3.html') && location.search === '?invitee=1'`, 'direct friend-share invitee landing');
  const shared = await state(cdp);
  check(shared.referral.referralId === 'REF-DEMO-001', 'sharing must preserve the canonical referral ID');
  check(shared.referral.currentStage === 'VIEWED', 'direct friend share should open the invitee landing and advance to VIEWED');
  check(shared.shareEvents.map((event) => event.channel).join(',') === 'MOMENTS_POSTER,SAVE_POSTER,WECHAT_FRIEND', 'R2 direct actions must record the three approved poster channels once each');

  await cdp.navigate('r1.html', MOBILE_390);
  await cdp.evaluate(`window.AmplifonDemoStore.setIdentity('MEMBER')`);
  check(!(await visible(cdp, '[data-referral-progress-entry]')), 'R1 must preserve the selected single-CTA reference composition; member progress stays in Me');
  check(await visible(cdp, '[data-share-channel="COPY_CODE"]'), 'R1 must expose its existing copy-code control as the fourth local share channel');
  await cdp.click('[data-share-channel="COPY_CODE"]');
  await cdp.waitFor(`window.AmplifonAnalytics.getEvents().some((event) => event.eventName === 'share_click' && event.channel === 'COPY_CODE')`, 'COPY_CODE share event');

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
  await cdp.evaluate(`document.querySelector('[data-referral-phone]').value = '';`);
  await cdp.click('[data-referral-verify]');
  check((await text(cdp, '[data-referral-feedback]')).includes('联系门店'), 'invalid phone verification should remain local and offer store contact');
  await cdp.evaluate(`document.querySelector('[data-referral-phone]').value = '8826';`);
  await cdp.click('[data-referral-verify]');
  await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'local invitee bind');
  const bound = await state(cdp);
  check(bound.identity.mode === 'INVITEE' && bound.identity.bindingStatus === 'BOUND', 'binding must not expose inviter member data to invitee');
  check(bound.referral.inviteeLeadId === 'LEAD-DEMO-001', 'bind must use the canonical invitee lead ID');
  check(bound.referral.stages.map((entry) => entry.stage).join(',') === 'SHARED,VIEWED,AUTHORIZED,BOUND', 'invitee stages must be ordered and retained');
  check(!(await visible(cdp, '[data-referral-verify]')), 'successful binding must hide the verification CTA');
  check(!(await visible(cdp, '[data-referral-phone]')), 'successful binding must hide the phone input');
  check(await visible(cdp, '[data-referral-bound-state]'), 'successful binding must reveal the bound state');
  check(await text(cdp, '[data-referral-bound-state] p') === '邀请已接受，下一步选择服务门店', 'bound state must direct the invitee to store selection');
  check(await cdp.evaluate(`document.querySelector('[data-referral-store-entry]')?.getAttribute('href') === 'stores.html?flow=referral&invitee=LEAD-DEMO-001'`), 'bound store entry must preserve the canonical referral invitee route');
  check(!(await text(cdp, '[data-referral-feedback]')).includes('听力测试'), 'successful binding feedback must not mention the online hearing test');
  check(await cdp.evaluate(`window.AmplifonAnalytics.getEvents().filter((event) => event.eventName === 'referral_phone_verified').length === 1`), 'successful binding must emit referral_phone_verified exactly once');
  check(await cdp.evaluate(`window.AmplifonAnalytics.getEvents().filter((event) => event.eventName === 'referral_bound').length === 1`), 'successful binding must emit referral_bound exactly once');
  await cdp.evaluate(`window.AmplifonReferralDemo.bindInvitee('8826')`);
  check((await state(cdp)).referral.stages.map((entry) => entry.stage).join(',') === 'SHARED,VIEWED,AUTHORIZED,BOUND', 'repeated binding must not advance or duplicate the BOUND stage');
  check(await cdp.evaluate(`window.AmplifonAnalytics.getEvents().filter((event) => event.eventName === 'referral_phone_verified').length === 1 && window.AmplifonAnalytics.getEvents().filter((event) => event.eventName === 'referral_bound').length === 1`), 'repeated binding must not duplicate successful binding events');
  await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', 'r3-invitee-bound-390x844.png'));
  check(!(await cdp.evaluate(`Array.from(document.querySelectorAll('a[href],[data-nav]')).some((node) => (node.getAttribute('href') || node.dataset.nav || '').split('?')[0].endsWith('r4.html'))`)), 'bound invitee must have no route to member-owned R4');
  await cdp.clickAndWaitForFile('[data-referral-store-entry]', 'stores.html');
  check((await state(cdp)).identity.mode === 'INVITEE', 'referral store entry must retain INVITEE mode');
  await cdp.navigate('points.html', MOBILE_390);
  check((await cdp.evaluate('document.body.innerText')).includes('请先验证会员身份'), 'invitee points route must remain private before member switch');
  check(!(await cdp.evaluate('document.body.innerText')).includes('REF-DEMO-001'), 'invitee points route must not disclose inviter reward relationship details');

  await cdp.send('Page.navigate', { url: pathToFileURL(path.join(root, 'screens', 'r4.html')).href + '?identity=member' });
  await cdp.waitFor(`document.body?.dataset.identityMode === 'member'`, 'explicit member R4 route');
  check(await visible(cdp, '[data-referral-progress]'), 'R4 must render the current referral progress');
  const boundR4 = await cdp.evaluate(`(() => ({
    stage: window.AmplifonDemoStore.getState().referral.currentStage,
    bodyText: document.body.innerText.replace(/\\s+/g, ' '),
    canonicalRecords: Array.from(document.querySelectorAll('[data-referral-record]')).filter((node) => {
      const rect = node.getBoundingClientRect(); const style = getComputedStyle(node);
      return !node.hidden && style.display !== 'none' && rect.width > 0 && rect.height > 0;
    }).length,
    historyRecords: document.querySelectorAll('[data-referral-history-record]').length,
    canonicalText: document.querySelector('[data-referral-record]')?.innerText.replace(/\\s+/g, ' ') || '',
    bodyText: document.body.innerText.replace(/\\s+/g, ' '),
    extras: document.querySelectorAll('[data-referral-reward-rule], .referral-demo-disclaimer, .history-demo-label, .referral-list-title, .gold-multiplier').length,
    advanceControls: document.querySelectorAll('[data-referral-advance]').length,
  }))()`);
  check(boundR4.stage === 'BOUND' && boundR4.canonicalRecords === 1 && boundR4.historyRecords === 2 && boundR4.advanceControls === 0,
    `R4 must preserve one canonical record plus two visual reference cards (got ${JSON.stringify(boundR4)})`);
  check(/李叔叔 · 已购机.*\+30,000/.test(boundR4.canonicalText),
    `R4 first visible card must match the selected reference (got ${JSON.stringify(boundR4.bodyText)})`);
  check(/周阿姨 · 已测听.*\+7,500 明日到账/.test(boundR4.bodyText) && /陈伯伯 · 已绑定.*待测听/.test(boundR4.bodyText),
    `R4 second and third visible cards must match the selected reference (got ${JSON.stringify(boundR4.bodyText)})`);
  check(boundR4.extras === 0 && !/60,000|累计推荐|历史演示|生产数据与到账状态|奖励规则/.test(boundR4.bodyText),
    `R4 must omit all non-reference annotations (got ${JSON.stringify(boundR4.bodyText)})`);

  // Lower-level DemoStore progression remains available only for deterministic non-UI reward fixtures.
  await cdp.evaluate(`(() => { const store = window.AmplifonDemoStore; for (const stage of ['ARRIVED', 'TESTED', 'PURCHASED']) store.advanceReferral(stage); store.issueReferralReward(500); })()`);
  const rewarded = await state(cdp);
  check(rewarded.referral.rewardStatus === 'ISSUED', 'purchase must issue the local reward');
  check(rewarded.points.transactions.filter((entry) => entry.referralId === 'REF-DEMO-001' && entry.reason === 'referral_reward').length === 1, 'reward must enter the shared points ledger exactly once');
  const balanceAfterReward = rewarded.points.availableBalance;
  await cdp.evaluate(`window.AmplifonDemoStore.issueReferralReward(500)`);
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
console.log('PASS direct local-only poster actions, R1 copy-code channel, and poster identity boundary');
console.log('PASS invitee binding remains isolated; member progress stops at BOUND while lower-level fixtures remain deterministic');
