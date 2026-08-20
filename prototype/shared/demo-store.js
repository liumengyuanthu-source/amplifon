/* ============================================================
   Amplifon 原型 · 演示数据仓库（重建版）
   契约：getState() / redeemPoints(sku,qty) / amplifon-demo-change 事件
   余额跨页面通过 localStorage 持久化
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'amplifon-demo-state-v1';

  function defaultState() {
    return {
      points: { availableBalance: 1260, pendingAmount: 7500, transactions: [] },
      mall: { orders: [] },
      member: { name: '王阿姨', tier: '金卡会员' },
      referral: {
        currentStage: 'TESTED',
        stages: [
          { stage: 'CREATED', occurredAt: '2026-08-01T10:00:00', sourceSystem: 'MP', sourceEventId: 'EV-1001' },
          { stage: 'SHARED', occurredAt: '2026-08-01T10:05:00', sourceSystem: 'MP', sourceEventId: 'EV-1002' },
          { stage: 'VIEWED', occurredAt: '2026-08-02T09:12:00', sourceSystem: 'MP', sourceEventId: 'EV-1003' },
          { stage: 'AUTHORIZED', occurredAt: '2026-08-02T09:15:00', sourceSystem: 'MP', sourceEventId: 'EV-1004' },
          { stage: 'BOUND', occurredAt: '2026-08-03T14:20:00', sourceSystem: 'CRM', sourceEventId: 'EV-1005' },
          { stage: 'ARRIVED', occurredAt: '2026-08-05T15:00:00', sourceSystem: 'STORE', sourceEventId: 'EV-1006' },
          { stage: 'TESTED', occurredAt: '2026-08-06T11:30:00', sourceSystem: 'STORE', sourceEventId: 'EV-1007' }
        ]
      },
      analytics: {
        events: [
          { occurredAt: '2026-08-01T10:05:12', eventName: 'share_click', channel: 'WECHAT_FRIEND', sourceSystem: 'MP', eventId: 'A-2001' },
          { occurredAt: '2026-08-02T08:40:00', eventName: 'share_click', channel: 'WECHAT_FRIEND', sourceSystem: 'MP', eventId: 'A-2002' },
          { occurredAt: '2026-08-03T16:02:00', eventName: 'share_click', channel: 'MOMENTS_POSTER', sourceSystem: 'MP', eventId: 'A-2003' },
          { occurredAt: '2026-08-04T12:22:00', eventName: 'share_click', channel: 'COPY_CODE', sourceSystem: 'MP', eventId: 'A-2004' }
        ]
      },
      shareEvents: [
        { channel: 'WECHAT_FRIEND', at: '2026-08-01' },
        { channel: 'WECHAT_FRIEND', at: '2026-08-02' },
        { channel: 'MOMENTS_POSTER', at: '2026-08-03' },
        { channel: 'COPY_CODE', at: '2026-08-04' }
      ]
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw); if (s && s.points && s.mall) { var d = defaultState(); if (!s.referral) s.referral = d.referral; if (!s.shareEvents) s.shareEvents = d.shareEvents; if (!s.analytics) s.analytics = d.analytics; if (!Array.isArray(s.points.transactions)) s.points.transactions = []; if (s.points.pendingAmount == null) s.points.pendingAmount = d.points.pendingAmount; return s; } }
    } catch (e) {}
    return defaultState();
  }
  var state = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function emit() {
    save();
    window.dispatchEvent(new CustomEvent('amplifon-demo-change', { detail: state }));
  }

  window.AmplifonDemoStore = {
    getState: function () { return state; },
    redeemPoints: function (sku, qty) {
      qty = qty || 1;
      var PRICE = { 'SKU-DRYBOX-001': 1200, 'SKU-CLEAN-KIT-001': 2600 };
      var cost = (PRICE[sku] || 1200) * qty;
      if (state.points.availableBalance < cost) throw new Error('INSUFFICIENT_POINTS');
      state.points.availableBalance -= cost;
      state.points.transactions.unshift({ type: 'redeem', sku: sku, points: -cost, at: Date.now() });
      state.mall.orders.unshift({
        orderId: 'DEMO' + String(Date.now()).slice(-8),
        sku: sku, qty: qty, points: cost, status: 'created', at: Date.now()
      });
      emit();
      return state;
    },
    addPoints: function (n, reason) {
      state.points.availableBalance += n;
      state.points.transactions.unshift({ type: 'earn', points: n, reason: reason || '', at: Date.now() });
      emit();
      return state;
    },
    advance: function (stage) {
      state.referral.currentStage = stage;
      state.referral.stages.push({
        stage: stage,
        occurredAt: new Date().toISOString().slice(0, 19),
        sourceSystem: 'DEMO', sourceEventId: 'EV-' + String(Date.now()).slice(-4)
      });
      emit();
      return state;
    },
    reset: function () { state = defaultState(); emit(); return state; }
  };

  /* 页面上的演示余额占位自动填充 */
  function fill() {
    document.querySelectorAll('[data-demo-balance]').forEach(function (el) {
      el.textContent = state.points.availableBalance.toLocaleString('zh-CN');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
  window.addEventListener('amplifon-demo-change', fill);
})();
