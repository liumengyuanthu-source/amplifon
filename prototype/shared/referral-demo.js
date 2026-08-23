/* Local-only R1–R4 referral demonstration. No external share, clipboard, or network integration. */
(function attachReferralDemo(global) {
  'use strict';

  var CHANNELS = { WECHAT_FRIEND: '发给微信好友', MOMENTS_POSTER: '生成朋友圈海报', SAVE_POSTER: '保存到相册', COPY_CODE: '复制邀请码' };
  var inviteeBindPromise = null;
  function store() { return global.AmplifonDemoStore; }
  if (!global.AmplifonAnalytics) {
    global.AmplifonAnalytics = {
      track: function (eventName, payload) { return store().track(eventName, payload); },
      getEvents: function () { return store().getEvents(); }
    };
  }
  function analytics(eventName, payload) { return global.AmplifonAnalytics.track(eventName, Object.assign({ localOnly: true }, payload || {})); }
  function stage(stageName) { return store().advanceReferral(stageName); }

  function shareReferral(channel) {
    if (!CHANNELS[channel]) throw new Error('UNKNOWN_SHARE_CHANNEL');
    if (store().getState().referral.currentStage === 'CREATED') stage('SHARED');
    store().recordShare(channel);
    analytics('share_click', { channel: channel, inviteCode: 'AMP8826' });
    var message = CHANNELS[channel] + '意图已记录（本地演示，不会实际发送或保存）';
    var feedback = document.querySelector('[data-share-feedback]'); if (feedback) feedback.textContent = message; else if (global.AmplifonToast) global.AmplifonToast(message);
    var inviteeLink = document.querySelector('[data-invitee-demo-link]'); if (inviteeLink) inviteeLink.hidden = false;
    return store().getState();
  }
  function prepareInviteeLanding() {
    var current = store().getState().referral.currentStage;
    if (current === 'CREATED') stage('SHARED');
    if (store().getState().referral.currentStage === 'SHARED') stage('VIEWED');
    store().setIdentity('INVITEE'); renderInvitee(); analytics('referral_landing_view', { channel: 'INVITE_LINK' });
  }
  function renderR1() {
    var copyCode = Array.prototype.find.call(document.querySelectorAll('.sub .s'), function (node) { return node.textContent.trim() === '复制邀请码'; });
    if (copyCode) { copyCode.setAttribute('data-share-channel', 'COPY_CODE'); copyCode.setAttribute('role', 'button'); copyCode.setAttribute('tabindex', '0'); }
    var summary = document.querySelector('[data-referral-summary]'); if (!summary) return;
    var referral = store().getState().referral;
    var label = referral.rewardStatus === 'ISSUED' ? '奖励已发放 +500 积分' : (referral.currentStage === 'CREATED' ? '生成海报，邀请亲友免费测听' : '当前进度：' + referral.currentStage);
    summary.innerHTML = '我的邀请进度<small>' + label + '</small>';
  }
  function renderPoster() {
    var identity = store().getDisplayIdentity(); var posterName = document.querySelector('[data-poster-name]'); var code = document.querySelector('[data-invite-code]');
    if (posterName) posterName.textContent = identity.displaySalutation || '王阿姨'; if (code) code.textContent = 'AMP 8826';
  }
  function renderInvitee() {
    var identity = store().getState().identity;
    var isBound = identity.mode === 'INVITEE' && identity.bindingStatus === 'BOUND';
    var inviteeName = document.querySelector('[data-invitee-name]'); var nickname = document.querySelector('[data-invitee-nickname]'); var binding = document.querySelector('[data-referral-bind-status]');
    if (inviteeName) inviteeName.textContent = identity.displaySalutation; if (nickname) nickname.textContent = identity.wechatNickname;
    if (binding) binding.textContent = isBound ? '已绑定本地演示线索' : '待手机号验证';
    document.body.classList.toggle('is-invitee-bound', isBound);
    var verification = document.querySelector('[data-referral-verification-controls]'); if (verification) { verification.hidden = isBound; verification.setAttribute('aria-hidden', isBound ? 'true' : 'false'); }
    var boundState = document.querySelector('[data-referral-bound-state]'); if (boundState) { boundState.hidden = !isBound; boundState.setAttribute('aria-hidden', isBound ? 'false' : 'true'); }
  }
  function bindInvitee(phoneLast4) {
    var feedback = document.querySelector('[data-referral-feedback]');
    var currentState = store().getState();
    if (currentState.identity.mode === 'INVITEE' && currentState.identity.bindingStatus === 'BOUND' && currentState.referral.currentStage === 'BOUND') {
      renderInvitee();
      return global.Promise.resolve({ ok: true, referralId: currentState.referral.referralId, leadId: currentState.referral.inviteeLeadId });
    }
    if (inviteeBindPromise) return inviteeBindPromise;
    inviteeBindPromise = global.AmplifonMockApi.request('identity.verify', { phoneLast4: phoneLast4 }, { delay: 0 }).then(function (verified) {
      if (!verified.ok) { document.body.classList.add('needs-referral-code'); if (feedback) feedback.textContent = '未找到会员，请联系门店；当前仍停留在本地演示页。'; analytics('referral_phone_verify_failed', { phoneLast4: phoneLast4 }); return verified; }
      return global.AmplifonMockApi.request('referral.bind', { referralId: store().getState().referral.referralId }, { delay: 0 }).then(function (bound) {
        stage('AUTHORIZED'); store().bindInviteeLead(bound.leadId); stage('BOUND'); analytics('referral_phone_verified', { phoneLast4: phoneLast4 }); analytics('referral_bound', { leadId: bound.leadId });
        document.body.classList.remove('needs-referral-code'); if (feedback) feedback.textContent = '验证并绑定成功（本地演示）；请选择服务门店。'; renderInvitee(); return bound;
      });
    }).catch(function (error) {
      if (feedback) feedback.textContent = '本地演示未能完成验证，请重试或联系门店。';
      analytics('referral_phone_verify_failed', { reason: error && error.message || 'UNKNOWN' });
      return { ok: false, error: { code: error && error.message || 'LOCAL_DEMO_ERROR' } };
    }).then(function (result) {
      inviteeBindPromise = null;
      return result;
    });
    return inviteeBindPromise;
  }
  function renderProgress() {
    var root = document.querySelector('[data-referral-progress]'); if (!root) return;
    var currentState = store().getState();
    if (currentState.identity.mode !== 'MEMBER') { root.innerHTML = ''; return; }
    var referral = currentState.referral;
    var boundStages = ['BOUND', 'ARRIVED', 'TESTED', 'PURCHASED'];
    var isBound = boundStages.indexOf(referral.currentStage) >= 0;
    var summaryCounts = [1, isBound ? 1 : 0, 0, 0];
    var summaryLabels = ['邀请', '绑定', '测听', '购机'];
    var stageMarkup = '<ol class="referral-stage-list" aria-label="推荐进度">'
      + '<li class="' + (isBound ? 'is-done' : 'is-current') + '"><span>绑定</span></li>'
      + '<li class="' + (isBound ? 'is-current' : 'is-pending') + '"><span>测听</span></li>'
      + '<li class="is-pending"><span>购机</span></li></ol>';
    var backgroundCard = function () {
      return '<article class="referral-record-card referral-background-card" data-referral-background-record aria-hidden="true">'
        + '<div class="referral-record-head"><i>邀</i><div><b>邀请记录 · 背景示例</b><small>未关联真实推荐数据</small></div><strong>未关联</strong></div>'
        + '<ol class="referral-stage-list is-background"><li><span>绑定</span></li><li><span>测听</span></li><li><span>购机</span></li></ol>'
        + '<p class="referral-evidence">仅用于还原旧版页面层次</p></article>';
    };
    root.innerHTML = '<div class="referral-progress-stack"><section class="referral-summary-grid" aria-label="邀请进度汇总">'
      + summaryLabels.map(function (label, index) { return '<div><b>' + summaryCounts[index] + '</b><span>' + label + '</span></div>'; }).join('')
      + '</section><article class="referral-record-card" data-referral-record data-referral-id="' + referral.referralId + '" data-store-id="' + referral.storeId + '">'
      + '<div class="referral-record-head"><i>' + referral.inviteeDisplaySalutation.slice(0, 1) + '</i><div><b>' + referral.inviteeDisplaySalutation + ' · ' + (isBound ? '已绑定' : '待绑定') + '</b><small>微信昵称：' + referral.inviteeWechatNickname + '</small></div><strong>' + (isBound ? '待测听' : '待绑定') + '</strong></div>'
      + stageMarkup + '<p class="referral-evidence">' + (isBound ? '绑定完成，下一步安排专业听力检查' : '等待受邀人完成验证与绑定') + '</p></article>'
      + backgroundCard() + backgroundCard() + '</div>';
  }
  function bindEvents() {
    document.addEventListener('click', function (event) {
      var channel = event.target.closest('[data-share-channel]'); if (channel) { event.preventDefault(); shareReferral(channel.dataset.shareChannel); return; }
      var verify = event.target.closest('[data-referral-verify]'); if (verify) { event.preventDefault(); bindInvitee((document.querySelector('[data-referral-phone]') || {}).value || ''); return; }
      var remind = event.target.closest('[data-remind-friend]'); if (remind) { event.preventDefault(); remind.dataset.demoReminded = 'true'; remind.textContent = '已记录提醒（演示）'; analytics('referral_remind_click', {}); global.AmplifonToast && global.AmplifonToast('已记录提醒意图（本地演示）'); }
    });
    document.addEventListener('keydown', function (event) {
      var channel = event.target.closest && event.target.closest('[data-share-channel]');
      if (channel && !channel.matches('button,a,input') && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); channel.click(); }
    });
  }
  function init() { var screen = document.body.dataset.screenId; bindEvents(); if (screen === 'MP-REFERRAL-01') renderR1(); if (screen === 'MP-REFERRAL-02') renderPoster(); if (screen === 'MP-REFERRAL-03') { if (new global.URLSearchParams(global.location.search).get('invitee') === '1') prepareInviteeLanding(); else renderInvitee(); } if (screen === 'MP-REFERRAL-04') renderProgress(); }
  global.AmplifonReferralDemo = Object.freeze({ shareReferral: shareReferral, bindInvitee: bindInvitee });
  global.addEventListener('amplifon-demo-change', function () { if (document.body.dataset.screenId === 'MP-REFERRAL-01') renderR1(); if (document.body.dataset.screenId === 'MP-REFERRAL-02') renderPoster(); if (document.body.dataset.screenId === 'MP-REFERRAL-03') renderInvitee(); if (document.body.dataset.screenId === 'MP-REFERRAL-04') renderProgress(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})(window);
