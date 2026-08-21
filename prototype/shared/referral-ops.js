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
    if (!kpis && !records) return;
    var rewards = rewardTransactions(state);
    var total = rewards.reduce(function (sum, entry) { return sum + Number(entry.points || 0); }, 0);
    if (kpis) kpis.innerHTML = '<div class="ops-kpi"><small>本地推荐奖励</small><b>+' + total.toLocaleString('zh-CN') + '</b></div><div class="ops-kpi"><small>奖励记录</small><b>' + rewards.length + '</b></div><div class="ops-kpi"><small>当前状态</small><b>' + (rewards.length ? '已发放' : '待确认') + '</b></div>';
    if (!records) return;
    if (!rewards.length) {
      records.innerHTML = '<p class="ops-empty">暂无已发放的本地推荐奖励；完成成交后将在同一积分流水中确认。</p>';
      return;
    }
    records.innerHTML = rewards.map(function (entry) {
      return '<tr data-referral-id="' + entry.referralId + '" data-transaction-id="' + entry.transactionId + '" data-reward-id="' + entry.rewardId + '"><td>王阿姨</td><td>推荐有礼奖励</td><td>+' + Number(entry.points).toLocaleString('zh-CN') + '</td><td>' + entry.transactionId + '</td><td>' + entry.referralId + '</td><td>' + (entry.rewardId || '待确认') + '</td><td>' + (entry.orderId || '待确认（无兑换订单）') + '</td><td><span class="tag ok">已发放</span></td></tr>';
    }).join('');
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
  function render() {
    var store = global.AmplifonDemoStore;
    if (!store) return;
    var state = store.getState();
    renderRewards(state);
    renderAnalytics(state);
  }
  global.addEventListener('amplifon-demo-change', render);
  if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', render, { once: true }); else render();
})(window);
