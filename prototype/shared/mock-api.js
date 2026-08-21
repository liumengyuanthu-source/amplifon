/* 本地 Mock API：不连接真实服务。 */
(function attachMockApi(global) {
  'use strict';
  var handlers = {
    'identity.verify': function (payload) {
      return payload.phoneLast4 === '8826'
        ? { ok: true, memberId: 'MEM-WANG-001' }
        : { ok: false, error: { code: 'MEMBER_NOT_FOUND', message: '未找到会员，请联系门店' } };
    },
    'store.intent': function (payload) {
      return { ok: true, intentId: 'INTENT-DEMO-001', storeId: payload.storeId };
    },
    'referral.bind': function () {
      return { ok: true, referralId: 'REF-DEMO-001', leadId: 'LEAD-DEMO-001' };
    },
    createRedemption: function () {
      return { ok: true, orderId: 'ORD-DEMO-001', status: 'CREATED_DEMO', pointsAmount: 1200 };
    }
  };

  global.AmplifonMockApi = {
    request: function (name, payload, options) {
      var delay = options && options.delay != null ? Number(options.delay) : 100;
      var input = payload || {};
      return new Promise(function (resolve) {
        global.setTimeout(function () {
          var handler = handlers[name];
          resolve(handler ? handler(input) : { ok: false, error: { code: 'MOCK_ROUTE_NOT_FOUND' } });
        }, Math.max(0, delay));
      });
    }
  };
})(window);
