/* Local-only R1–R4 referral demonstration. No external share, clipboard, or network integration. */
(function attachReferralDemo(global) {
  'use strict';

  var CHANNELS = { WECHAT_FRIEND: '微信好友', MOMENTS_POSTER: '朋友圈海报', SAVE_POSTER: '保存海报', COPY_CODE: '复制邀请码' };
  var NEXT_STAGE = { BOUND: 'ARRIVED', ARRIVED: 'TESTED', TESTED: 'PURCHASED' };
  var lastTrigger = null;
  function store() { return global.AmplifonDemoStore; }
  if (!global.AmplifonAnalytics) {
    global.AmplifonAnalytics = {
      track: function (eventName, payload) { return store().track(eventName, payload); },
      getEvents: function () { return store().getEvents(); }
    };
  }
  function analytics(eventName, payload) { return global.AmplifonAnalytics.track(eventName, Object.assign({ localOnly: true }, payload || {})); }
  function stage(stageName) { return store().advanceReferral(stageName); }

  function ensureShareSheet() {
    var sheet = document.querySelector('[data-share-sheet]');
    if (sheet) return sheet;
    sheet = document.createElement('div');
    sheet.className = 'referral-share-sheet'; sheet.hidden = true;
    sheet.setAttribute('data-share-sheet', ''); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'referral-share-title');
    sheet.innerHTML = '<div class="referral-share-sheet__panel"><div class="referral-share-sheet__handle" aria-hidden="true"></div><h2 id="referral-share-title">演示分享</h2><p>本地演示：记录分享意图，不会调用微信、相册、剪贴板或任何外部服务。</p><div class="referral-share-sheet__actions">'
      + Object.keys(CHANNELS).map(function (channel) { return '<button type="button" data-share-channel="' + channel + '">' + CHANNELS[channel] + '</button>'; }).join('')
      + '</div><p class="referral-share-feedback" data-share-feedback aria-live="polite"></p><a class="referral-share-sheet__progress" data-share-progress href="r4.html" hidden>查看邀请进度</a><button type="button" class="referral-share-sheet__close" data-share-close>取消</button></div>';
    document.body.appendChild(sheet); return sheet;
  }
  function focusables(sheet) { return Array.prototype.slice.call(sheet.querySelectorAll('button:not([disabled]),[href],input:not([disabled])')); }
  function openShareSheet(trigger) { var sheet = ensureShareSheet(); lastTrigger = trigger || document.activeElement; sheet.hidden = false; document.body.classList.add('referral-share-open'); focusables(sheet)[0].focus(); }
  function closeShareSheet() { var sheet = document.querySelector('[data-share-sheet]'); if (!sheet || sheet.hidden) return; sheet.hidden = true; document.body.classList.remove('referral-share-open'); if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus(); }
  function shareReferral(channel) {
    if (!CHANNELS[channel]) throw new Error('UNKNOWN_SHARE_CHANNEL');
    if (store().getState().referral.currentStage === 'CREATED') stage('SHARED');
    store().recordShare(channel);
    analytics('share_click', { channel: channel, inviteCode: 'AMP8826' });
    var feedback = document.querySelector('[data-share-feedback]'); if (feedback) feedback.textContent = CHANNELS[channel] + '意图已记录（本地演示）';
    var progress = document.querySelector('[data-share-progress]'); if (progress) progress.hidden = false;
    return store().getState();
  }
  function prepareInviteeLanding() {
    var current = store().getState().referral.currentStage;
    if (current === 'CREATED') stage('SHARED');
    if (store().getState().referral.currentStage === 'SHARED') stage('VIEWED');
    store().setIdentity('INVITEE'); renderInvitee(); analytics('referral_landing_view', { channel: 'INVITE_LINK' });
  }
  function renderR1() {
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
    var isBound = identity.bindingStatus === 'BOUND';
    var inviteeName = document.querySelector('[data-invitee-name]'); var nickname = document.querySelector('[data-invitee-nickname]'); var binding = document.querySelector('[data-referral-bind-status]');
    if (inviteeName) inviteeName.textContent = identity.displaySalutation; if (nickname) nickname.textContent = identity.wechatNickname;
    if (binding) binding.textContent = isBound ? '已绑定本地演示线索' : '待手机号验证';
    document.body.classList.toggle('is-invitee-bound', isBound);
    var completion = document.querySelector('[data-invitee-completion]'); if (completion) { completion.hidden = !isBound; completion.setAttribute('aria-hidden', isBound ? 'false' : 'true'); }
  }
  function bindInvitee(phoneLast4) {
    var feedback = document.querySelector('[data-referral-feedback]');
    return global.AmplifonMockApi.request('identity.verify', { phoneLast4: phoneLast4 }, { delay: 0 }).then(function (verified) {
      if (!verified.ok) { document.body.classList.add('needs-referral-code'); if (feedback) feedback.textContent = '未找到会员，请联系门店；当前仍停留在本地演示页。'; analytics('referral_phone_verify_failed', { phoneLast4: phoneLast4 }); return verified; }
      return global.AmplifonMockApi.request('referral.bind', { referralId: store().getState().referral.referralId }, { delay: 0 }).then(function (bound) {
        stage('AUTHORIZED'); store().bindInviteeLead(bound.leadId); stage('BOUND'); analytics('referral_phone_verified', { phoneLast4: phoneLast4 }); analytics('referral_bound', { leadId: bound.leadId });
        document.body.classList.remove('needs-referral-code'); if (feedback) feedback.textContent = '验证并绑定成功（本地演示）；可继续体验听力测试与到店服务。'; renderInvitee(); return bound;
      });
    }).catch(function (error) {
      if (feedback) feedback.textContent = '本地演示未能完成验证，请重试或联系门店。';
      analytics('referral_phone_verify_failed', { reason: error && error.message || 'UNKNOWN' });
      return { ok: false, error: { code: error && error.message || 'LOCAL_DEMO_ERROR' } };
    });
  }
  function renderProgress() {
    var root = document.querySelector('[data-referral-progress]'); if (!root) return;
    var currentState = store().getState(); if (currentState.identity.mode !== 'MEMBER') { root.innerHTML = ''; return; } var referral = currentState.referral; var labels = { BOUND: '已绑定', ARRIVED: '已到店', TESTED: '已测听', PURCHASED: '已成交' }; var next = NEXT_STAGE[referral.currentStage]; var order = ['BOUND', 'ARRIVED', 'TESTED', 'PURCHASED'];
    var reward = currentState.points.transactions.find(function (entry) { return entry.referralId === referral.referralId && entry.reason === 'referral_reward'; });
    var rewardPoints = reward ? reward.points : referral.rewardPoints;
    var stageIndex = order.indexOf(referral.currentStage);
    var counts = [1, stageIndex >= 0 ? 1 : 0, stageIndex >= 1 ? 1 : 0, stageIndex >= 3 ? 1 : 0];
    root.innerHTML = '<div class="referral-live-card" data-referral-record data-referral-id="' + referral.referralId + '" data-store-id="' + referral.storeId + '"><div class="referral-summary-grid">'
      + ['已邀请','已绑定','已到店','已购机'].map(function (label, index) { return '<div><b>' + counts[index] + '</b><span>' + label + '</span></div>'; }).join('')
      + '</div><section class="referral-record-card"><div class="referral-record-head"><i>' + referral.inviteeDisplaySalutation.slice(0, 1) + '</i><div><b>' + referral.inviteeDisplaySalutation + ' · ' + (labels[referral.currentStage] || '待验证') + '</b><small>微信昵称：' + referral.inviteeWechatNickname + '</small></div><strong>' + (referral.rewardStatus === 'ISSUED' ? '+' + rewardPoints : '待奖励') + '</strong></div><ol class="referral-stage-list">'
      + order.map(function (item) { return '<li class="' + (order.indexOf(item) <= stageIndex ? 'is-done' : '') + '">' + labels[item] + '</li>'; }).join('')
      + '</ol><p class="referral-evidence">关系 ' + referral.referralId + ' · 门店 ' + referral.storeId + '</p><p data-referral-reward>' + (referral.rewardStatus === 'ISSUED' ? '奖励已发放：+' + rewardPoints + ' 积分，已写入同一积分流水。' : '完成成交后将发放 +' + rewardPoints + ' 演示积分。') + '</p>'
      + (next ? '<button type="button" class="remind" data-referral-advance>推进演示阶段：' + labels[next] + '</button>' : referral.currentStage === 'PURCHASED' ? '<button type="button" class="remind" data-referral-advance disabled>演示阶段已完成</button>' : '<button type="button" class="remind" data-referral-advance disabled>等待受邀人完成验证</button>') + '</section></div>';
  }
  function advanceProgress() { var next = NEXT_STAGE[store().getState().referral.currentStage]; if (!next) return store().getState(); stage(next); analytics('referral_stage_advanced', { referralStage: next }); if (next === 'PURCHASED') store().issueReferralReward(500); renderProgress(); return store().getState(); }
  function bindEvents() {
    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-action="share"]'); if (trigger) { event.preventDefault(); openShareSheet(trigger); return; }
      var channel = event.target.closest('[data-share-channel]'); if (channel) { event.preventDefault(); shareReferral(channel.dataset.shareChannel); return; }
      if (event.target.closest('[data-share-close]') || event.target.matches('[data-share-sheet]')) { closeShareSheet(); return; }
      var verify = event.target.closest('[data-referral-verify]'); if (verify) { event.preventDefault(); bindInvitee((document.querySelector('[data-referral-phone]') || {}).value || ''); return; }
      if (event.target.closest('[data-referral-advance]')) { event.preventDefault(); advanceProgress(); return; }
      var remind = event.target.closest('[data-remind-friend]'); if (remind) { event.preventDefault(); remind.dataset.demoReminded = 'true'; remind.textContent = '已记录提醒（演示）'; analytics('referral_remind_click', {}); global.AmplifonToast && global.AmplifonToast('已记录提醒意图（本地演示）'); }
    });
    document.addEventListener('keydown', function (event) {
      var sheet = document.querySelector('[data-share-sheet]'); if (event.key === 'Escape' && sheet && !sheet.hidden) { event.preventDefault(); closeShareSheet(); return; }
      if (event.key === 'Tab' && sheet && !sheet.hidden) { var targets = focusables(sheet); var first = targets[0]; var last = targets[targets.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }
    });
  }
  function init() { var screen = document.body.dataset.screenId; bindEvents(); if (screen === 'MP-REFERRAL-01') renderR1(); if (screen === 'MP-REFERRAL-02') { ensureShareSheet(); renderPoster(); } if (screen === 'MP-REFERRAL-03') { if (new global.URLSearchParams(global.location.search).get('invitee') === '1') prepareInviteeLanding(); else renderInvitee(); } if (screen === 'MP-REFERRAL-04') renderProgress(); }
  global.AmplifonReferralDemo = Object.freeze({ openShareSheet: openShareSheet, closeShareSheet: closeShareSheet, shareReferral: shareReferral, bindInvitee: bindInvitee, advanceReferral: advanceProgress, issueReward: function (points) { return store().issueReferralReward(points); } });
  global.addEventListener('amplifon-demo-change', function () { if (document.body.dataset.screenId === 'MP-REFERRAL-01') renderR1(); if (document.body.dataset.screenId === 'MP-REFERRAL-02') renderPoster(); if (document.body.dataset.screenId === 'MP-REFERRAL-03') renderInvitee(); if (document.body.dataset.screenId === 'MP-REFERRAL-04') renderProgress(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})(window);
