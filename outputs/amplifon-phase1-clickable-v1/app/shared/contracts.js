(function (global) {
  'use strict';

  const operations = {
    getMemberProfile: { method: 'GET', path: '/v1/member/profile', screenIds: ['MP-HOME-01', 'MP-MY-01'] },
    getServiceSummary: { method: 'GET', path: '/v1/member/services/summary', screenIds: ['MP-HOME-01', 'MP-SERVICE-01'] },
    getBenefits: { method: 'GET', path: '/v1/member/benefits', screenIds: ['MP-BENEFITS-01'] },
    getMemberCode: { method: 'GET', path: '/v1/member/code', screenIds: ['MP-MEMBER-CODE-01'] },
    refreshMemberCode: { method: 'POST', path: '/v1/member/code/refresh', screenIds: ['MP-MEMBER-CODE-01'] },
    getReferralRules: { method: 'GET', path: '/v1/referrals/rules', screenIds: ['MP-REFERRAL-01'] },
    createInvitation: { method: 'POST', path: '/v1/referrals/invitations', screenIds: ['MP-REFERRAL-01', 'MP-REFERRAL-02'] },
    checkReferralEligibility: { method: 'POST', path: '/v1/referrals/eligibility-checks', screenIds: ['MP-REFERRAL-02'] },
    bindReferral: { method: 'POST', path: '/v1/referrals/bindings', screenIds: ['MP-REFERRAL-02', 'PC-STORE-01'] },
    getReferralProgress: { method: 'GET', path: '/v1/referrals/progress', screenIds: ['MP-REFERRAL-03', 'MP-REFERRAL-04'] },
    getPointsAccounts: { method: 'GET', path: '/v1/points/accounts', screenIds: ['MP-POINTS-01', 'MP-MY-01'] },
    getOrganizationContext: { method: 'GET', path: '/v1/organizations/context', screenIds: ['PC-DASHBOARD-01', 'PC-STORE-01'] },
    getDashboardMetrics: { method: 'GET', path: '/v1/operations/dashboard', screenIds: ['PC-DASHBOARD-01', 'PC-STORE-01'] },
    getExceptions: { method: 'GET', path: '/v1/operations/exceptions', screenIds: ['PC-EXCEPTION-01', 'PC-STORE-01'] },
    submitBindingReview: { method: 'POST', path: '/v1/operations/binding-reviews', screenIds: ['PC-STORE-01', 'PC-EXCEPTION-01'] },
    actOnException: { method: 'POST', path: '/v1/operations/exceptions/{exceptionId}/actions', screenIds: ['PC-EXCEPTION-01'] },
    generateMonthlyReport: { method: 'POST', path: '/v1/operations/reports/monthly', screenIds: ['PC-DASHBOARD-01'] },
    exportMonthlyReport: { method: 'GET', path: '/v1/operations/reports/{reportId}/export', screenIds: ['PC-DASHBOARD-01'] }
    ,getProducts: { method:'GET', path:'/v1/member/products', screenIds:['MP-PRODUCTS-01'] }
    ,getProductDetail: { method:'GET', path:'/v1/member/products/{productId}', screenIds:['MP-PRODUCT-DETAIL-01'] }
    ,getStores: { method:'GET', path:'/v1/stores', screenIds:['MP-STORES-01'] }
    ,getStoreDetail: { method:'GET', path:'/v1/stores/{storeId}', screenIds:['MP-STORE-DETAIL-01'] }
    ,getMallCatalog: { method:'GET', path:'/v1/mall/catalog', screenIds:['MP-MALL-01','MP-MALL-PRODUCT-01'] }
    ,getMallProduct: { method:'GET', path:'/v1/mall/products/{skuId}', screenIds:['MP-MALL-PRODUCT-01'] }
    ,getAddresses: { method:'GET', path:'/v1/member/addresses', screenIds:['MP-MALL-ADDRESS-01','MP-MALL-CONFIRM-01'] }
    ,upsertAddress: { method:'POST', path:'/v1/member/addresses', screenIds:['MP-MALL-ADDRESS-01'] }
    ,createRedemption: { method:'POST', path:'/v1/mall/redemptions', screenIds:['MP-MALL-CONFIRM-01'] }
    ,getAnalyticsSummary: { method:'GET', path:'/v1/operations/analytics/referral', screenIds:['PC-ANALYTICS-01'] }
    ,ingestBusinessEvent: { method:'POST', path:'/v1/integration/events', screenIds:['MP-REFERRAL-04','PC-ANALYTICS-01'] }
    ,getMembers: { method:'GET', path:'/v1/operations/members', screenIds:['PC-MEMBERS-01'] }
    ,getAmbassadorMigration: { method:'GET', path:'/v1/operations/ambassadors/migration', screenIds:['PC-AMBASSADORS-01'] }
    ,getRewardReconciliation: { method:'GET', path:'/v1/operations/rewards/reconciliation', screenIds:['PC-REWARDS-01'] }
    ,getReports: { method:'GET', path:'/v1/operations/reports', screenIds:['PC-REPORTS-01'] }
    ,getRuleVersions: { method:'GET', path:'/v1/operations/rules', screenIds:['PC-RULES-01'] }
  };

  global.AmplifonContracts = Object.freeze({
    version: '0.1.0-presales',
    envelope: ['requestId', 'data', 'asOf', 'source', 'status', 'errors'],
    hierarchyLevels: ['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE'],
    operations: Object.freeze(operations)
  });
})(window);
