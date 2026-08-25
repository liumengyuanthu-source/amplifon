/* Canonical four-level organization hierarchy for runtime and handoff validation. */
(function attachOrganizationHierarchy(global) {
  'use strict';
  var levels = Object.freeze(['HQ', 'REGION', 'CITY', 'STORE']);
  var nodes = Object.freeze({
    CN: Object.freeze({ level: 'HQ', label: '全国总部', children: Object.freeze(['EAST', 'SOUTH']) }),
    EAST: Object.freeze({ level: 'REGION', label: '华东大区', children: Object.freeze(['SHANGHAI']) }),
    SHANGHAI: Object.freeze({ level: 'CITY', label: '上海市', children: Object.freeze(['STORE-XUHUI-001']) }),
    'STORE-XUHUI-001': Object.freeze({ level: 'STORE', label: '徐汇门店', children: Object.freeze([]) }),
    SOUTH: Object.freeze({ level: 'REGION', label: '华南大区（空范围演示）', children: Object.freeze([]) }),
  });
  global.AmplifonOrganizationHierarchy = Object.freeze({
    contractId: 'AMPLIFON-CN-ORG-V2', levels: levels,
    roots: Object.freeze({ hq: 'CN', store: 'STORE-XUHUI-001' }), nodes: nodes,
  });
})(window);
