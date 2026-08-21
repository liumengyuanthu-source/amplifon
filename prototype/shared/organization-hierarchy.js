/* Canonical machine-readable organization hierarchy for runtime and handoff validation. */
(function attachOrganizationHierarchy(global) {
  'use strict';

  var levels = Object.freeze(['HQ', 'REGION_GROUP', 'REGION', 'CITY', 'STORE']);
  var nodes = Object.freeze({
    CN: Object.freeze({ level: 'HQ', label: '全国', children: Object.freeze(['EAST', 'SOUTH']) }),
    EAST: Object.freeze({ level: 'REGION_GROUP', label: '华东大区', children: Object.freeze(['EAST-1']) }),
    'EAST-1': Object.freeze({ level: 'REGION', label: '上海区域', children: Object.freeze(['SHANGHAI']) }),
    SHANGHAI: Object.freeze({ level: 'CITY', label: '上海市', children: Object.freeze(['STORE-XUHUI-001']) }),
    'STORE-XUHUI-001': Object.freeze({ level: 'STORE', label: '徐汇门店', children: Object.freeze([]) }),
    SOUTH: Object.freeze({ level: 'REGION_GROUP', label: '华南大区（空范围夹具）', children: Object.freeze([]) })
  });

  global.AmplifonOrganizationHierarchy = Object.freeze({
    contractId: 'AMPLIFON-CN-ORG-V1',
    levels: levels,
    roots: Object.freeze({ hq: 'CN', store: 'STORE-XUHUI-001' }),
    nodes: nodes
  });
})(window);
