/* Local-only PC referral consumers. They render the same Demo Store records as mobile. */
(function attachReferralOps(global) {
  'use strict';

  var CHANNELS = ['WECHAT_FRIEND', 'MOMENTS_POSTER', 'SAVE_POSTER', 'COPY_CODE'];
  var CHANNEL_LABELS = {
    WECHAT_FRIEND: '微信好友', MOMENTS_POSTER: '朋友圈海报',
    SAVE_POSTER: '保存海报', COPY_CODE: '复制邀请码'
  };
  function by(selector) { return global.document && global.document.querySelector(selector); }
  function rewardTransactions(state) {
    return state.points.transactions.filter(function (entry) { return entry.type === 'referral_reward'; });
  }
  function renderRewards(state) {
    var kpis = by('[data-reward-kpis]');
    var records = by('[data-reward-records]');
    var relationships = by('[data-reward-relationships]');
    if (!kpis && !records && !relationships) return;
    var rewards = rewardTransactions(state);
    var total = rewards.reduce(function (sum, entry) { return sum + Number(entry.points || 0); }, 0);
    if (kpis) kpis.innerHTML = '<article class="ops-kpi" data-reward-summary="points"><small>所选周期积分</small><b>' + total.toLocaleString('zh-CN') + '</b><em>DemoStore 演示流水</em></article><article class="ops-kpi" data-reward-summary="records"><small>奖励记录</small><b>' + rewards.length + '</b><em>生产汇总待 SCRM 接口</em></article><article class="ops-kpi" data-reward-summary="members"><small>获奖会员</small><b>' + (rewards.length ? '1' : '0') + '</b><em>去重口径待确认</em></article><article class="ops-kpi" data-reward-summary="pending"><small>待处理</small><b>' + (rewards.length ? '0' : '1') + '</b><em>当前推荐尚未达奖励条件</em></article>';
    if (records) {
      if (!rewards.length) records.innerHTML = '<tr><td colspan="8" class="ops-empty">暂无已发放奖励；当前 BOUND 状态不满足奖励条件。</td></tr>';
      else records.innerHTML = rewards.map(function (entry) {
        return '<tr data-referral-id="' + entry.referralId + '" data-transaction-id="' + entry.transactionId + '" data-reward-id="' + entry.rewardId + '"><td>王阿姨</td><td>推荐有礼奖励</td><td>+' + Number(entry.points).toLocaleString('zh-CN') + '</td><td>' + entry.transactionId + '</td><td>' + entry.referralId + '</td><td>' + (entry.rewardId || '待确认') + '</td><td>' + (entry.orderId || '待确认（无兑换订单）') + '</td><td><span class="tag ok">已发放</span></td></tr>';
      }).join('');
    }
    if (relationships) relationships.innerHTML = '<tr data-referral-id="' + state.referral.referralId + '"><td>' + state.referral.referralId + '</td><td>王阿姨</td><td>' + state.referral.inviteeDisplaySalutation + ' / ' + state.referral.inviteeWechatNickname + '</td><td>' + storeLabel(state) + '</td><td>' + state.referral.currentStage + '</td><td>' + state.referral.rewardStatus + '</td></tr>';
  }
  function renderAnalytics(state) {
    var kpis = by('[data-kpis]');
    var channels = by('[data-channels]');
    var events = by('[data-events]');
    if (!kpis && !channels && !events) return;
    var shares = state.shareEvents.filter(function (entry) { return CHANNELS.indexOf(entry.channel) !== -1; });
    var counts = CHANNELS.reduce(function (memo, channel) { memo[channel] = shares.filter(function (entry) { return entry.channel === channel; }).length; return memo; }, {});
    if (kpis) kpis.innerHTML = '<div class="kpi"><small>邀请</small><b>1</b></div><div class="kpi" data-analytics-kpi="shares"><small>分享</small><b>' + shares.length + '</b></div><div class="kpi"><small>当前阶段</small><b>' + state.referral.currentStage + '</b></div><div class="kpi"><small>可用积分</small><b>' + state.points.availableBalance.toLocaleString('zh-CN') + '</b></div>';
    if (channels) channels.innerHTML = CHANNELS.map(function (channel) {
      return '<div class="ch" data-share-channel="' + channel + '"><b>' + channel + ' · ' + CHANNEL_LABELS[channel] + '</b><div class="track"><div class="fill" style="width:' + (counts[channel] ? '100' : '0') + '%"></div></div><span>' + counts[channel] + '</span></div>';
    }).join('');
    if (events) {
      events.innerHTML = shares.length ? shares.map(function (entry) {
        return '<div class="event"><code>' + entry.channel + '</code><span>' + entry.shareEventId + '</span><span>' + entry.referralId + ' · ' + entry.source + '</span></div>';
      }).join('') : '<p class="empty">暂无本地分享事件</p>';
    }
  }
  function storeLabel(state) {
    var storeId = state.referral.storeId || state.store.selectedStoreId;
    var hierarchy = global.AmplifonOrganizationHierarchy;
    return hierarchy && hierarchy.nodes && hierarchy.nodes[storeId]
      ? hierarchy.nodes[storeId].label
      : '待 IT 接口确认';
  }
  function renderBindings(state) {
    var body = by('[data-binding-records]');
    if (!body) return;
    var referral = state.referral;
    var label = storeLabel(state);
    body.innerHTML = '<tr data-binding-row data-referral-id="' + referral.referralId + '"><td>' + referral.referralId + '</td><td>王阿姨</td><td>' + referral.inviteeDisplaySalutation + ' / ' + referral.inviteeWechatNickname + '</td><td data-binding-store>' + label + '</td><td data-binding-stage>' + referral.currentStage + '</td><td data-binding-reward>' + referral.rewardStatus + '</td><td>待 IT 接口确认</td></tr>';
    var recordCount = by('[data-binding-kpi="record-count"]');
    var stage = by('[data-binding-kpi="stage"]');
    var reward = by('[data-binding-kpi="reward"]');
    var scope = by('[data-binding-kpi="scope"]');
    if (recordCount) recordCount.textContent = '1';
    if (stage) stage.textContent = referral.currentStage;
    if (reward) reward.textContent = referral.rewardStatus;
    if (scope) scope.textContent = label;
  }
  function renderExceptions(state) {
    var body = by('[data-exception-records]');
    if (!body) return;
    var referral = state.referral;
    var label = storeLabel(state);
    var noManualAction = referral.currentStage === 'BOUND' && referral.rewardStatus === 'NOT_ELIGIBLE';
    var outcome = noManualAction ? '无需人工处理' : '待人工核对';
    body.innerHTML = '<tr data-exception-row data-referral-id="' + referral.referralId + '"><td>' + referral.referralId + '</td><td data-exception-store>' + label + '</td><td data-exception-stage>' + referral.currentStage + '</td><td>' + referral.rewardStatus + '</td><td data-exception-outcome><span class="tag ' + (noManualAction ? 'ok' : 'bad') + '">' + outcome + '</span></td><td>待 IT 接口确认</td></tr>';
    var checks = by('[data-exception-kpi="checks"]');
    var blocking = by('[data-exception-kpi="blocking"]');
    var stage = by('[data-exception-kpi="stage"]');
    var reward = by('[data-exception-kpi="reward"]');
    if (checks) checks.textContent = '1';
    if (blocking) blocking.textContent = noManualAction ? '0' : '1';
    if (stage) stage.textContent = referral.currentStage;
    if (reward) reward.textContent = referral.rewardStatus;
  }
  function render() {
    var store = global.AmplifonDemoStore;
    if (!store) return;
    var state = store.getState();
    renderRewards(state);
    renderAnalytics(state);
    renderBindings(state);
    renderExceptions(state);
  }
  global.AmplifonReferralOps = Object.freeze({ render: render });
  global.addEventListener('amplifon-demo-change', render);
  if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', render, { once: true }); else render();
})(window);
