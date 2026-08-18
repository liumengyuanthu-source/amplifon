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
    getStores: { items:[{ storeId:'STORE-DEMO-XUHUI', displayName:'演示：徐汇门店', distanceMeters:1800, phoneMasked:'021-****0001' }] },
    getMallCatalog: { items:[{ skuId:'SKU-DEMO-001', displayName:'演示：干燥盒', pointsPrice:1200, inventoryStatus:'待接口确认' }] },
    getAnalyticsSummary: { mode:'ILLUSTRATIVE_RULE_BASED' }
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
