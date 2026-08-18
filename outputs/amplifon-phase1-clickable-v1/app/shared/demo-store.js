(function attachAmplifonDemoStore(global) {
  'use strict';

  const STORAGE_KEY = 'amplifon-phase1-demo-v2';
  const now = () => new Date().toISOString();
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const stageOrder = ['CREATED','SHARED','VIEWED','AUTHORIZED','BOUND','ARRIVED','TESTED','PURCHASED','REWARDED'];

  function initialState() {
    return {
      version: 2,
      mode: 'ILLUSTRATIVE_RULE_BASED',
      actors: [
        { actorId:'ACT-WANG', role:'MEMBER', personaId:'PER-01', displayName:'爱听戏的王阿姨', legalNameMasked:'王**', memberId:'M-DEMO-WANG-001', levelCode:'L3', scope:'SELF' },
        { actorId:'ACT-LI', role:'INVITEE', personaId:'PER-02', displayName:'李叔叔', legalNameMasked:'李**', memberId:'M-DEMO-LI-001', scope:'SELF' },
        { actorId:'ACT-CHEN', role:'STORE_STAFF', personaId:'PER-03', displayName:'陈老师', staffId:'S-DEMO-CHEN-001', scope:'STORE-XUHUI' },
        { actorId:'ACT-ZHOU', role:'HQ_OPERATOR', personaId:'PER-04', displayName:'周经理', staffId:'HQ-DEMO-ZHOU-001', scope:'GLOBAL' },
        { actorId:'ACT-JASON', role:'IT_OWNER', personaId:'PER-05', displayName:'Jason', staffId:'IT-DEMO-JASON-001', scope:'SYSTEM_METADATA' }
      ],
      personas: [
        { personaId:'LEVEL_1_MEMBER', levelCode:'L1', levelDisplayName:'等级展示名待接口返回', rewardMultiplier:null, need:'看懂基础权益与服务入口', digitalConfidence:'LOW' },
        { personaId:'LEVEL_2_MEMBER', levelCode:'L2', levelDisplayName:'等级展示名待接口返回', rewardMultiplier:null, need:'理解升级条件和权益差值', digitalConfidence:'MEDIUM' },
        { personaId:'WANG_AUNTIE', levelCode:'L3', levelDisplayName:'金卡会员', rewardMultiplier:1.5, memberId:'M-DEMO-WANG-001', memberName:'王秀兰', memberNameMasked:'王**', wechatNickname:'爱听戏的王阿姨', displayName:'爱听戏的王阿姨', need:'把可信服务分享给熟人并看清积分变化', digitalConfidence:'MEDIUM', dataLabel:'演示配置；生产等级名与倍率待确认' },
        { personaId:'LEVEL_4_MEMBER', levelCode:'L4', levelDisplayName:'等级展示名待接口返回', rewardMultiplier:null, need:'查看高等级权益、规则和服务确定性', digitalConfidence:'HIGH' }
      ],
      activePersonaId: 'WANG_AUNTIE',
      invite: { invitationId:'INV-DEMO-001', referralCode:'AMP8826', campaignId:'CMP-DEMO-0818', status:'CREATED', createdAt:now(), expiresAt:'待接口确认', posterStatus:'READY' },
      shareEvents: [],
      referral: { relationId:'REL-DEMO-001', refereeDisplayName:'李叔叔', refereeMemberId:'M-DEMO-LI-001', currentStage:'CREATED', relationStatus:'ACTIVE', protectionUntil:'演示：90天后', stages:[{ stage:'CREATED', status:'SUCCESS', occurredAt:now(), sourceSystem:'PROJECT_DEMO', sourceEventId:'evt-created-001' }] },
      points: { availableBalance:1260, gradeBalance:8200, pendingAmount:0, ledger:[{ entryId:'P-DEMO-OPEN', amount:1260, balanceAfter:1260, reasonCode:'OPENING_BALANCE', status:'POSTED', occurredAt:now(), label:'演示期初可用积分' }] },
      products: [
        { productId:'PRD-DEMO-001', displayName:'演示：耳背式助听设备', model:'型号待接口返回', serialNumberMasked:'SN-****-8826', warrantyStatus:'IN_WARRANTY', warrantyEnd:'待接口确认', fittingStoreId:'STORE-XUHUI' }
      ],
      stores: [
        { storeId:'STORE-XUHUI', displayName:'演示：徐汇门店', city:'上海市', address:'地址待门店接口返回', phone:'400-***-8826', distanceKm:1.8, openHours:'营业时间待确认', latitude:null, longitude:null },
        { storeId:'STORE-JINGAN', displayName:'演示：静安门店', city:'上海市', address:'地址待门店接口返回', phone:'400-***-8826', distanceKm:3.2, openHours:'营业时间待确认', latitude:null, longitude:null }
      ],
      mall: {
        catalog:[{ skuId:'SKU-DRYBOX-001', displayName:'演示：助听器干燥盒', pointsPrice:1200, stockStatus:'IN_STOCK_DEMO', imageLabel:'干燥盒' }],
        addresses:[{ addressId:'ADDR-DEMO-001', recipientNameMasked:'王**', mobileMasked:'138****0000', addressMasked:'演示地址（生产需脱敏）', isDefault:true }],
        orders:[]
      },
      organization: { hierarchy:['GLOBAL','REGION','AREA','CITY','STORE'], currentStoreId:'STORE-XUHUI', demoPath:['全国','华东大区','上海区域','上海市','徐汇门店'] },
      analytics: { events:[] },
      ui: { lastShareChannel:null, lastAction:null }
    };
  }

  function read() {
    try {
      const saved = global.localStorage?.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialState();
    } catch { return initialState(); }
  }

  let state = read();

  function emit() {
    try { global.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    try { global.dispatchEvent?.(new global.CustomEvent('amplifon-demo-change', { detail:clone(state) })); } catch {}
    return clone(state);
  }

  function activePersona() { return state.personas.find((persona) => persona.personaId === state.activePersonaId); }

  function track(eventName, properties) {
    state.analytics.events.push({ eventId:`AE-${String(state.analytics.events.length + 1).padStart(4,'0')}`, eventName, occurredAt:now(), personaId:state.activePersonaId, relationId:state.referral.relationId, ...clone(properties || {}) });
    state.ui.lastAction = eventName;
    return emit();
  }

  function addStage(stage, sourceSystem, sourceEventId) {
    const existing = state.referral.stages.find((item) => item.stage === stage && item.status === 'SUCCESS');
    if (!existing) state.referral.stages.push({ stage, status:'SUCCESS', occurredAt:now(), sourceSystem, sourceEventId });
    state.referral.currentStage = stage;
  }

  function postPoints(reasonCode, baseAmount, label) {
    if (state.points.ledger.some((entry) => entry.reasonCode === reasonCode && entry.status === 'POSTED')) return;
    const multiplier = activePersona()?.rewardMultiplier || 1;
    const amount = Math.round(baseAmount * multiplier);
    state.points.availableBalance += amount;
    state.points.ledger.unshift({ entryId:`P-${reasonCode}-${state.points.ledger.length + 1}`, amount, baseAmount, multiplier, balanceAfter:state.points.availableBalance, reasonCode, status:'POSTED', occurredAt:now(), label });
  }

  const sourceForStage = {
    VIEWED:'WECHAT_MINIPROGRAM', AUTHORIZED:'WECHAT_MINIPROGRAM', BOUND:'REFERRAL_SERVICE',
    ARRIVED:'CRM_OR_STORE_TBD', TESTED:'CRM_HEARING_TEST', PURCHASED:'YS_ORDER', REWARDED:'SCRM_POINTS', CLAWED_BACK:'SCRM_POINTS'
  };

  function advance(stage) {
    if (![...stageOrder, 'CLAWED_BACK'].includes(stage)) throw new Error(`Unsupported demo stage: ${stage}`);
    if (stage === 'CLAWED_BACK') {
      if (!state.points.ledger.some((entry) => entry.reasonCode === 'REFERRAL_PURCHASE_CLAWBACK')) {
        const purchase = state.points.ledger.find((entry) => entry.reasonCode === 'REFERRAL_PURCHASE');
        const amount = -(purchase?.amount || Math.round(20000 * (activePersona()?.rewardMultiplier || 1)));
        state.points.availableBalance += amount;
        state.points.ledger.unshift({ entryId:'P-CLAWBACK-001', amount, balanceAfter:state.points.availableBalance, reasonCode:'REFERRAL_PURCHASE_CLAWBACK', status:'POSTED', occurredAt:now(), label:'演示：退机扣回购机奖励' });
      }
      addStage('CLAWED_BACK', sourceForStage.CLAWED_BACK, 'scrm-clawback-demo');
      state.referral.relationStatus = 'CLAWED_BACK';
      track('referral_reward_clawed_back', { amount:state.points.ledger[0].amount, sourceSystem:sourceForStage.CLAWED_BACK });
      return emit();
    }
    addStage(stage, sourceForStage[stage] || 'PROJECT_DEMO', `evt-${stage.toLowerCase()}-demo`);
    if (stage === 'TESTED') state.points.pendingAmount = Math.round(5000 * (activePersona()?.rewardMultiplier || 1));
    if (stage === 'PURCHASED') state.points.pendingAmount += Math.round(20000 * (activePersona()?.rewardMultiplier || 1));
    if (stage === 'REWARDED') {
      postPoints('REFERRAL_HEARING_TEST', 5000, '演示：好友完成测听奖励');
      postPoints('REFERRAL_PURCHASE', 20000, '演示：好友购机奖励');
      state.points.pendingAmount = 0;
    }
    track(`referral_stage_${stage.toLowerCase()}`, { stage, sourceSystem:sourceForStage[stage] || 'PROJECT_DEMO' });
    return emit();
  }

  function share(channel) {
    const allowed = ['WECHAT_FRIEND','MOMENTS_POSTER','SAVE_ALBUM','COPY_CODE'];
    if (!allowed.includes(channel)) throw new Error(`Unsupported share channel: ${channel}`);
    state.shareEvents.push({ shareEventId:`SHARE-${String(state.shareEvents.length + 1).padStart(3,'0')}`, invitationId:state.invite.invitationId, channel, displayName:activePersona()?.wechatNickname, occurredAt:now(), status:'SIMULATED' });
    state.invite.status = 'SHARED';
    state.ui.lastShareChannel = channel;
    addStage('SHARED', 'WECHAT_MINIPROGRAM', `share-${channel.toLowerCase()}-${state.shareEvents.length}`);
    track('referral_share', { channel, invitationId:state.invite.invitationId, nameSource:'wechat_nickname' });
    return emit();
  }

  function redeemPoints(skuId, quantity = 1) {
    const sku = state.mall.catalog.find((item) => item.skuId === skuId);
    if (!sku) throw new Error('Unknown mall SKU');
    const amount = sku.pointsPrice * quantity;
    if (state.points.availableBalance < amount) throw new Error('INSUFFICIENT_POINTS');
    state.points.availableBalance -= amount;
    const orderId = `ORD-DEMO-${String(state.mall.orders.length + 1).padStart(3,'0')}`;
    state.points.ledger.unshift({ entryId:`P-REDEEM-${state.points.ledger.length + 1}`, amount:-amount, balanceAfter:state.points.availableBalance, reasonCode:'MALL_REDEMPTION', status:'POSTED', occurredAt:now(), label:`积分商城兑换：${sku.displayName} ×${quantity}`, orderId });
    state.mall.orders.unshift({ orderId, skuId, quantity, pointsAmount:amount, status:'CREATED_DEMO', addressId:state.mall.addresses.find((item) => item.isDefault)?.addressId || null, createdAt:now() });
    track('mall_redemption_created', { orderId, skuId, quantity, pointsAmount:amount });
    return emit();
  }

  function reset() { state = initialState(); return emit(); }
  function getState() { return clone(state); }
  function setPersona(personaId) {
    if (!state.personas.some((persona) => persona.personaId === personaId)) throw new Error('Unknown persona');
    state.activePersonaId = personaId;
    return emit();
  }

  global.AmplifonDemoStore = Object.freeze({ getState, reset, share, advance, track, setPersona, redeemPoints, stageOrder:Object.freeze(stageOrder) });
})(window);
