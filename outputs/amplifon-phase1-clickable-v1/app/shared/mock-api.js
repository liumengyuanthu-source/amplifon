(function (global) {
  'use strict';

  const fixtures = {
    getMemberProfile: { memberId: 'M-DEMO-WANG-001', memberNameMasked: '王**', wechatNickname: '爱听戏的王阿姨', displayName: '爱听戏的王阿姨', levelCode:'L3', levelDisplayName:'金卡会员', rewardMultiplier:1.5 },
    getServiceSummary: { nextServiceDate: '示例：2026-09-18', serviceStoreName: '示例：安湃声静安门店' },
    getBenefits: { items: [{ type: 'cleaning', remaining: 2 }, { type: 'hearing-check', remaining: 1 }] },
    getMemberCode: { token: 'ILLUSTRATIVE-CODE', expiresAt: '示例：120秒后' },
    refreshMemberCode: { token: 'ILLUSTRATIVE-CODE-REFRESHED', expiresAt: '示例：120秒后' },
    getReferralRules: { campaignId: 'C-ILLUSTRATIVE', effectivePeriod: '待确认' },
    createInvitation: { invitationId: 'I-ILLUSTRATIVE-001', posterStatus: 'ready' },
    checkReferralEligibility: { eligible: true, reasonCode: 'ILLUSTRATIVE_PASS' },
    bindReferral: { bindingId: 'B-ILLUSTRATIVE-001', status: 'pending-review' },
    getReferralProgress: { relationId: 'REL-DEMO-001', stage: 'CREATED', rewardStatus: 'pending' },
    getPointsAccounts: { availableBalance: 1260, expiringBalance: 180 },
    getOrganizationContext: { viewScope: 'HQ', level: 'GLOBAL', nodeId: 'CN', allowedChildren: [{ level: 'REGION', nodeId: 'EAST', name: '华东大区' }] },
    getDashboardMetrics: { scope: 'GLOBAL', metrics: [{ id: 'referrals', value: 328 }, { id: 'conversion', value: '27.4%' }] },
    getExceptions: { items: [{ exceptionId: 'E-ILLUSTRATIVE-001', type: 'binding-review', status: 'open' }] },
    submitBindingReview: { reviewId: 'R-ILLUSTRATIVE-001', status: 'accepted' },
    actOnException: { exceptionId: 'E-ILLUSTRATIVE-001', status: 'in-progress' },
    generateMonthlyReport: { reportId: 'REPORT-ILLUSTRATIVE-001', status: 'ready' },
    exportMonthlyReport: { reportId: 'REPORT-ILLUSTRATIVE-001', downloadUrl: '#illustrative-download' },
    getProducts: { items:[{ productId:'PRODUCT-DEMO-001', status:'IN_WARRANTY', displayName:'演示：助听设备', warrantyTo:'待接口确认' }] },
    getProductDetail: { productId:'PRD-DEMO-001', displayName:'演示：耳背式助听设备', model:'待接口确认', serialNumberMasked:'SN-****-8826', warrantyStatus:'IN_WARRANTY' },
    getStores: { items:[{ storeId:'STORE-DEMO-XUHUI', displayName:'演示：徐汇门店', distanceMeters:1800, phoneMasked:'021-****0001' }] },
    getStoreDetail: { storeId:'STORE-XUHUI', displayName:'演示：徐汇门店', address:'待接口确认', phone:'400-***-8826', openHours:'待确认' },
    getMallCatalog: { items:[{ skuId:'SKU-DEMO-001', displayName:'演示：干燥盒', pointsPrice:1200, inventoryStatus:'待接口确认' }] },
    getMallProduct: { skuId:'SKU-DRYBOX-001', displayName:'演示：助听器干燥盒', pointsPrice:1200, stockStatus:'IN_STOCK_DEMO' },
    getAddresses: { items:[{ addressId:'ADDR-DEMO-001', recipientNameMasked:'王**', mobileMasked:'138****0000', isDefault:true }] },
    upsertAddress: { addressId:'ADDR-DEMO-001', status:'SAVED_DEMO' },
    createRedemption: { orderId:'ORD-DEMO-001', status:'CREATED_DEMO', pointsAmount:1200 },
    getAnalyticsSummary: { mode:'ILLUSTRATIVE_RULE_BASED' },
    getMembers: { items:[{ memberId:'M-DEMO-WANG-001', displayName:'爱听戏的王阿姨', levelCode:'L3', status:'ACTIVE' }] },
    getAmbassadorMigration: { items:[{ migrationId:'MIG-DEMO-001', memberId:'M-DEMO-WANG-001', status:'PENDING_REVIEW' }] },
    getRewardReconciliation: { items:[{ entryId:'P-DEMO-OPEN', sourceSystem:'SCRM_POINTS', status:'MATCHED_DEMO' }] },
    getReports: { items:[{ reportId:'REPORT-DEMO-001', period:'示例月份', status:'READY_DEMO' }] },
    getRuleVersions: { items:[{ ruleVersion:'RULE-DEMO-001', status:'DRAFT_DEMO', effectiveFrom:'待确认' }] }
  };

  function envelope(operationId, outcome) {
    const base = {
      requestId: `mock-${operationId}-001`,
      data: JSON.parse(JSON.stringify(fixtures[operationId] || null)),
      asOf: 'illustrative',
      source: '待确认',
      status: 'mock',
      errors: []
    };
    if (outcome === 'error') return { ...base, data: null, status: 'error', errors: [{ code: 'MOCK_ERROR', message: '模拟错误；真实错误码待确认' }] };
    if (outcome === 'empty') return { ...base, data: Array.isArray(base.data) ? [] : null, status: 'empty' };
    if (outcome === 'permission-denied') return { ...base, data: null, status: 'permission-denied', errors: [{ code: 'PERMISSION_DENIED', message: '当前角色无权执行此操作' }] };
    const demo = global.AmplifonDemoStore?.getState?.();
    if (demo && operationId === 'getMemberProfile') base.data = demo.personas.find((persona) => persona.personaId === demo.activePersonaId);
    if (demo && operationId === 'createInvitation') base.data = { ...demo.invite, referrerDisplayName:demo.personas.find((persona) => persona.personaId === demo.activePersonaId)?.wechatNickname };
    if (demo && operationId === 'getReferralProgress') base.data = { ...demo.referral, points:demo.points };
    if (demo && operationId === 'getPointsAccounts') base.data = demo.points;
    if (demo && operationId === 'getAnalyticsSummary') base.data = demo.analytics;
    if (demo && operationId === 'getProducts') base.data = { items:demo.products };
    if (demo && operationId === 'getProductDetail') base.data = demo.products[0];
    if (demo && operationId === 'getStores') base.data = { items:demo.stores };
    if (demo && operationId === 'getStoreDetail') base.data = demo.stores[0];
    if (demo && operationId === 'getMallCatalog') base.data = { items:demo.mall.catalog };
    if (demo && operationId === 'getMallProduct') base.data = demo.mall.catalog[0];
    if (demo && operationId === 'getAddresses') base.data = { items:demo.mall.addresses };
    if (demo && operationId === 'getMembers') base.data = { items:demo.actors.filter((actor) => actor.role === 'MEMBER') };
    if (demo && operationId === 'getRewardReconciliation') base.data = { items:demo.points.ledger };
    return base;
  }

  global.AmplifonMockApi = Object.freeze({
    request(operationId, input, options) {
      const delay = Math.max(0, Number(options?.delay ?? 160));
      const outcome = options?.outcome || 'success';
      return new Promise((resolve) => setTimeout(() => resolve(envelope(operationId, outcome)), delay));
    },
    outcomes: Object.freeze(['success', 'empty', 'error', 'permission-denied'])
  });
})(window);
