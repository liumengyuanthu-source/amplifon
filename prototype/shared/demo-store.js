/* ============================================================
   Amplifon 原型 · 统一演示状态
   契约：getState() / redeemPoints() / addPoints() / advance() / reset()
   新增：setIdentity() / verifyMember() / track() / getEvents()
   ============================================================ */
(function attachAmplifonDemoStore(global) {
  'use strict';

  var STORAGE_KEY = 'amplifon-demo-state-v2';
  var LEGACY_STORAGE_KEY = 'amplifon-demo-state-v1';
  var CANONICAL_XUHUI_STORE_ID = 'STORE-XUHUI-001';
  var LEGACY_STORE_IDS = { 'STORE-XH-001': CANONICAL_XUHUI_STORE_ID };
  var CATALOG = {
    'SKU-DRYBOX-001': {
      name: '祖玛珑英国梨与小苍兰香水室内藤条香薰扩香', price: 1200, image: 'mall-diffuser-hero.png', stockStatus: 'DEMO_AVAILABLE'
    }
  };
  var ADDRESSES = {
    'ADDR-DEMO-01': {
      recipient: '王阿姨', phoneMasked: '138****8826', region: '上海市 徐汇区', detailMasked: '***路 **号'
    }
  };

  function now() { return new Date().toISOString(); }

  function defaultState() {
    return {
      schemaVersion: 2,
      identity: {
        mode: 'GUEST',
        wechatNickname: '上善若水',
        crmCustomerName: null,
        displaySalutation: '上善若水',
        bindingStatus: 'UNBOUND',
        referralInviterId: null
      },
      member: { memberId: null, tierCode: null, tierLabel: null, homeStoreId: null },
      store: { selectedStoreId: CANONICAL_XUHUI_STORE_ID },
      points: { availableBalance: 2680, pendingAmount: 7500, transactions: [] },
      mall: {
        selectedSku: 'SKU-DRYBOX-001', orders: [], addressId: 'ADDR-DEMO-01',
        catalog: CATALOG, addresses: ADDRESSES, lastRedemptionOrderId: null
      },
      referral: {
        referralId: 'REF-DEMO-001', inviterMemberId: 'MEM-WANG-001', inviteeLeadId: null,
        currentStage: 'CREATED', stages: [], rewardStatus: 'NOT_ELIGIBLE',
        inviteeDisplaySalutation: '李伯伯', inviteeWechatNickname: '上善若水', rewardPoints: 500,
        storeId: CANONICAL_XUHUI_STORE_ID, orgScope: CANONICAL_XUHUI_STORE_ID
      },
      analytics: { events: [] },
      shareEvents: []
    };
  }

  function identityFixture(mode, inviterId) {
    if (mode === 'MEMBER') {
      return {
        identity: {
          mode: 'MEMBER', wechatNickname: '爱听戏的王阿姨', crmCustomerName: '王秀兰',
          displaySalutation: '王阿姨', bindingStatus: 'BOUND', referralInviterId: inviterId || null
        },
        member: { memberId: 'MEM-WANG-001', tierCode: 'GOLD', tierLabel: '金卡会员', homeStoreId: 'STORE-XUHUI-001' }
      };
    }
    if (mode === 'INVITEE') {
      return {
        identity: {
          mode: 'INVITEE', wechatNickname: '上善若水', crmCustomerName: null,
          displaySalutation: '李伯伯', bindingStatus: 'PENDING_VERIFICATION', referralInviterId: 'MEM-WANG-001'
        },
        member: { memberId: null, tierCode: null, tierLabel: null, homeStoreId: null }
      };
    }
    return {
      identity: {
        mode: 'GUEST', wechatNickname: '上善若水', crmCustomerName: null,
        displaySalutation: '上善若水', bindingStatus: 'UNBOUND', referralInviterId: null
      },
      member: { memberId: null, tierCode: null, tierLabel: null, homeStoreId: null }
    };
  }

  function applyV2(saved) {
    var state = defaultState();
    if (!saved || saved.schemaVersion !== 2) return state;
    ['identity', 'member', 'store', 'points', 'mall', 'referral', 'analytics'].forEach(function (key) {
      if (saved[key] && typeof saved[key] === 'object') Object.assign(state[key], saved[key]);
    });
    if (Array.isArray(saved.shareEvents)) state.shareEvents = saved.shareEvents;
    if (!Array.isArray(state.points.transactions)) state.points.transactions = [];
    if (!Array.isArray(state.mall.orders)) state.mall.orders = [];
    if (!state.mall.catalog || typeof state.mall.catalog !== 'object') state.mall.catalog = CATALOG;
    if (!state.mall.addresses || typeof state.mall.addresses !== 'object') state.mall.addresses = ADDRESSES;
    if (!Array.isArray(state.referral.stages)) state.referral.stages = [];
    if (!Array.isArray(state.analytics.events)) state.analytics.events = [];
    return state;
  }

  function normalizeReferralRewards(state) {
    var changed = false;
    var referral = state.referral || {};
    state.points.transactions.forEach(function (entry) {
      if (!entry || entry.reason !== 'referral_reward' || entry.referralId !== referral.referralId) return;
      if (entry.type !== 'referral_reward') { entry.type = 'referral_reward'; changed = true; }
      if (!entry.rewardId) { entry.rewardId = 'REWARD-DEMO-001'; changed = true; }
      if (entry.orderId !== null) { entry.orderId = null; changed = true; }
      if (!entry.inviterMemberId) { entry.inviterMemberId = referral.inviterMemberId || null; changed = true; }
      if (!entry.inviteeLeadId) { entry.inviteeLeadId = referral.inviteeLeadId || null; changed = true; }
      if (!Number.isFinite(Number(entry.points))) { entry.points = 500; changed = true; }
    });
    return changed;
  }

  function normalizeReferralScope(state) {
    var referral = state.referral || {};
    var changed = false;
    if (!referral.storeId) { referral.storeId = CANONICAL_XUHUI_STORE_ID; changed = true; }
    if (!referral.orgScope) { referral.orgScope = referral.storeId; changed = true; }
    state.referral = referral;
    return changed;
  }

  function canonicalStoreId(storeId) {
    return LEGACY_STORE_IDS[storeId] || storeId;
  }

  function normalizeStoreIds(state) {
    var changed = false;
    var fields = [
      [state.store, 'selectedStoreId'],
      [state.member, 'homeStoreId'],
      [state.referral, 'storeId'],
      [state.referral, 'orgScope']
    ];
    fields.forEach(function (entry) {
      var owner = entry[0]; var key = entry[1];
      if (!owner || !owner[key]) return;
      var canonical = canonicalStoreId(owner[key]);
      if (canonical !== owner[key]) { owner[key] = canonical; changed = true; }
    });
    [state.shareEvents, state.analytics && state.analytics.events, state.points && state.points.transactions].forEach(function (entries) {
      if (!Array.isArray(entries)) return;
      entries.forEach(function (entry) {
        if (!entry || typeof entry !== 'object') return;
        ['storeId', 'orgScope'].forEach(function (key) {
          var canonical = canonicalStoreId(entry[key]);
          if (canonical && canonical !== entry[key]) { entry[key] = canonical; changed = true; }
        });
      });
    });
    return changed;
  }

  function normalizePublishedBalance(state) {
    if (!state.points || !state.mall) return false;
    var pristine = state.points.availableBalance === 1260
      && Array.isArray(state.points.transactions) && state.points.transactions.length === 0
      && Array.isArray(state.mall.orders) && state.mall.orders.length === 0;
    if (!pristine) return false;
    state.points.availableBalance = 2680;
    return true;
  }

  function persistLoadedState(loaded) {
    try { global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded)); } catch (error) {}
  }

  function migrateV1(saved) {
    var state = defaultState();
    if (!saved || typeof saved !== 'object') return state;
    if (saved.points && Array.isArray(saved.points.transactions)) state.points.transactions = saved.points.transactions;
    if (saved.mall && Array.isArray(saved.mall.orders)) state.mall.orders = saved.mall.orders;
    if (saved.referral && Array.isArray(saved.referral.stages)) state.referral.stages = saved.referral.stages;
    return state;
  }

  function load() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var applied = applyV2(JSON.parse(saved));
        var normalizedRewards = normalizeReferralRewards(applied);
        var normalizedScope = normalizeReferralScope(applied);
        var normalizedStores = normalizeStoreIds(applied);
        var normalizedBalance = normalizePublishedBalance(applied);
        if (normalizedRewards || normalizedScope || normalizedStores || normalizedBalance) persistLoadedState(applied);
        return applied;
      }
      var legacy = global.localStorage && global.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        var migrated = migrateV1(JSON.parse(legacy));
        normalizeReferralRewards(migrated);
        normalizeReferralScope(migrated);
        normalizeStoreIds(migrated);
        persistLoadedState(migrated);
        return migrated;
      }
    } catch (error) {}
    return defaultState();
  }

  var state = load();

  function save() {
    try { global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) {}
  }

  function emit() {
    save();
    try { global.dispatchEvent(new global.CustomEvent('amplifon-demo-change', { detail: state })); } catch (error) {}
    return state;
  }

  function screenId() {
    return global.document && global.document.body && global.document.body.dataset
      ? global.document.body.dataset.screenId || null
      : null;
  }

  function setIdentity(mode) {
    if (['GUEST', 'MEMBER', 'INVITEE'].indexOf(mode) === -1) throw new Error('UNKNOWN_IDENTITY_MODE');
    var fixture = identityFixture(mode);
    state.identity = fixture.identity;
    state.member = fixture.member;
    return emit();
  }

  function verifyMember() {
    if (state.identity.mode === 'MEMBER') return state;
    var inviterId = state.identity.mode === 'INVITEE' ? state.identity.referralInviterId : null;
    var fixture = identityFixture('MEMBER', inviterId);
    state.identity = fixture.identity;
    state.member = fixture.member;
    return emit();
  }

  var REFERRAL_STAGES = ['CREATED', 'SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND', 'ARRIVED', 'TESTED', 'PURCHASED'];

  function advanceReferral(stage) {
    var requestedIndex = REFERRAL_STAGES.indexOf(stage);
    if (requestedIndex === -1) throw new Error('UNKNOWN_REFERRAL_STAGE');
    var currentIndex = REFERRAL_STAGES.indexOf(state.referral.currentStage);
    if (requestedIndex <= currentIndex) return state;
    if (requestedIndex !== currentIndex + 1) throw new Error('REFERRAL_STAGE_OUT_OF_ORDER');
    state.referral.currentStage = stage;
    state.referral.stages.push({
      stage: stage, occurredAt: new Date().toISOString().slice(0, 19),
      sourceSystem: 'DEMO', sourceEventId: 'EV-' + String(Date.now()).slice(-4),
      referralId: state.referral.referralId,
      inviterMemberId: state.referral.inviterMemberId,
      inviteeLeadId: state.referral.inviteeLeadId,
      storeId: state.referral.storeId,
      orgScope: state.referral.orgScope
    });
    emit();
    return state;
  }

  function bindInviteeLead(leadId) {
    state.referral.inviteeLeadId = leadId;
    state.identity.mode = 'INVITEE';
    state.identity.wechatNickname = '上善若水';
    state.identity.displaySalutation = '李伯伯';
    state.identity.crmCustomerName = null;
    state.identity.bindingStatus = 'BOUND';
    state.identity.referralInviterId = state.referral.inviterMemberId;
    state.member = { memberId: null, tierCode: null, tierLabel: null, homeStoreId: null };
    state.referral.inviteeDisplaySalutation = state.identity.displaySalutation;
    state.referral.inviteeWechatNickname = state.identity.wechatNickname;
    emit();
    return state;
  }

  function issueReferralReward(amount) {
    if (state.referral.currentStage !== 'PURCHASED') throw new Error('REFERRAL_REWARD_NOT_ELIGIBLE');
    var existing = state.points.transactions.find(function (entry) {
      return entry.referralId === state.referral.referralId && (entry.type === 'referral_reward' || entry.reason === 'referral_reward');
    });
    if (existing) {
      state.referral.rewardStatus = 'ISSUED';
      return emit();
    }
    var points = Number(amount || state.referral.rewardPoints || 500);
    state.referral.rewardPoints = points;
    state.points.availableBalance += points;
    state.points.transactions.unshift({
      transactionId: 'POINTS-DEMO-' + String(state.points.transactions.length + 1).padStart(3, '0'),
      type: 'referral_reward', points: points, reason: 'referral_reward', rewardId: 'REWARD-DEMO-001',
      referralId: state.referral.referralId, inviterMemberId: state.referral.inviterMemberId,
      inviteeLeadId: state.referral.inviteeLeadId, storeId: state.referral.storeId,
      orgScope: state.referral.orgScope, orderId: null, at: Date.now()
    });
    state.referral.rewardStatus = 'ISSUED';
    track('referral_reward_issued', { points: points, localOnly: true });
    return state;
  }

  function recordShare(channel) {
    var channels = ['WECHAT_FRIEND', 'MOMENTS_POSTER', 'SAVE_POSTER', 'COPY_CODE'];
    if (channels.indexOf(channel) === -1) throw new Error('UNKNOWN_SHARE_CHANNEL');
    var event = {
      shareEventId: 'SHARE-DEMO-' + String(state.shareEvents.length + 1).padStart(3, '0'),
      occurredAt: now(), channel: channel, source: 'LOCAL_DEMO',
      referralId: state.referral.referralId, inviterMemberId: state.referral.inviterMemberId,
      inviteeLeadId: state.referral.inviteeLeadId, storeId: state.referral.storeId,
      orgScope: state.referral.orgScope
    };
    state.shareEvents.push(event);
    emit();
    return event;
  }

  function selectServiceStore(storeId) {
    var canonical = canonicalStoreId(storeId);
    if (!canonical) throw new Error('STORE_ID_REQUIRED');
    state.store.selectedStoreId = canonical;
    if (state.identity.mode === 'MEMBER') state.member.homeStoreId = canonical;
    state.referral.storeId = canonical;
    state.referral.orgScope = canonical;
    return emit();
  }

  function track(eventName, payload) {
    var event = Object.assign({}, payload || {}, {
      eventId: 'AN-DEMO-' + String(state.analytics.events.length + 1).padStart(4, '0'),
      occurredAt: now(),
      eventName: eventName,
      screenId: screenId(),
      memberId: state.member.memberId,
      referralId: state.referral.referralId,
      inviterMemberId: state.referral.inviterMemberId,
      inviteeLeadId: state.referral.inviteeLeadId
    });
    state.analytics.events.push(event);
    emit();
    return event;
  }

  global.AmplifonDemoStore = {
    getState: function () { return state; },
    getDisplayIdentity: function () {
      return Object.assign({}, state.identity, { tierLabel: state.member.tierLabel });
    },
    getEvents: function () { return state.analytics.events; },
    setIdentity: setIdentity,
    verifyMember: verifyMember,
    track: track,
    recordShare: recordShare,
    selectServiceStore: selectServiceStore,
    selectSku: function (sku) {
      if (!state.mall.catalog[sku]) throw new Error('SKU_NOT_FOUND');
      state.mall.selectedSku = sku;
      return emit();
    },
    setAddress: function (address) {
      var addressId = typeof address === 'string' ? address : address && address.addressId;
      if (!state.mall.addresses[addressId]) throw new Error('ADDRESS_NOT_FOUND');
      state.mall.addressId = addressId;
      return emit();
    },
    getOrder: function (orderId) {
      return state.mall.orders.find(function (order) { return order.orderId === orderId; }) || null;
    },
    redeemPoints: function (sku, qty) {
      qty = Number(qty || 1);
      if (state.identity.mode !== 'MEMBER') throw new Error('MEMBER_VERIFICATION_REQUIRED');
      if (!Number.isInteger(qty) || qty < 1) throw new Error('INVALID_QUANTITY');
      var product = state.mall.catalog[sku];
      if (!product || product.stockStatus !== 'DEMO_AVAILABLE') throw new Error('SKU_NOT_AVAILABLE');
      var existingOrder = state.mall.orders.find(function (order) {
        return order.sku === sku && order.qty === qty && order.status === 'created';
      });
      if (existingOrder) {
        state.mall.selectedSku = sku;
        state.mall.lastRedemptionOrderId = existingOrder.orderId;
        return emit();
      }
      var cost = product.price * qty;
      if (state.points.availableBalance < cost) throw new Error('INSUFFICIENT_POINTS');
      var timestamp = Date.now();
      var orderId = 'ORDER-DEMO-' + String(state.mall.orders.length + 1).padStart(3, '0');
      var order = {
        orderId: orderId, sku: sku, qty: qty, points: cost, status: 'created', at: timestamp,
        addressId: state.mall.addressId
      };
      state.points.availableBalance -= cost;
      state.points.transactions.unshift({
        transactionId: 'POINTS-DEMO-' + String(state.points.transactions.length + 1).padStart(3, '0'),
        type: 'redeem', sku: sku, points: -cost, orderId: orderId, at: timestamp
      });
      state.mall.selectedSku = sku;
      state.mall.orders.unshift(order);
      state.mall.lastRedemptionOrderId = orderId;
      track('mall_redemption_confirm', { sku: sku, orderId: orderId, points: cost, localOnly: true });
      return state;
    },
    addPoints: function (amount, reason) {
      state.points.availableBalance += amount;
      state.points.transactions.unshift({
        transactionId: 'POINTS-DEMO-' + String(state.points.transactions.length + 1).padStart(3, '0'),
        type: 'earn', points: amount, reason: reason || '', at: Date.now()
      });
      emit();
      return state;
    },
    advance: function (stage) {
      return advanceReferral(stage);
    },
    advanceReferral: advanceReferral,
    bindInviteeLead: bindInviteeLead,
    issueReferralReward: issueReferralReward,
    reset: function () { state = defaultState(); return emit(); }
  };

  function fill() {
    if (!global.document || !global.document.querySelectorAll) return;
    global.document.querySelectorAll('[data-demo-balance]').forEach(function (element) {
      element.textContent = state.points.availableBalance.toLocaleString('zh-CN');
    });
  }
  if (global.document) {
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', fill);
    else fill();
  }
  global.addEventListener && global.addEventListener('amplifon-demo-change', fill);
})(window);
