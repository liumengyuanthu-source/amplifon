/* Desktop dashboard interaction contract. Local prototype data only. */
(function attachOpsRuntime(global) {
  'use strict';

  var ORG = Object.freeze({
    CN: Object.freeze({ level: 'HQ', label: '全国', children: Object.freeze(['EAST']) }),
    EAST: Object.freeze({ level: 'REGION_GROUP', label: '华东大区', children: Object.freeze(['EAST-1']) }),
    'EAST-1': Object.freeze({ level: 'REGION', label: '上海区域', children: Object.freeze(['SHANGHAI']) }),
    SHANGHAI: Object.freeze({ level: 'CITY', label: '上海市', children: Object.freeze(['STORE-XUHUI-001']) }),
    'STORE-XUHUI-001': Object.freeze({ level: 'STORE', label: '徐汇门店', children: Object.freeze([]) }),
  });
  var ROOTS = Object.freeze({ hq: 'CN', store: 'STORE-XUHUI-001' });

  function error(code) { return { ok: false, code: code }; }
  function root() { return global.document && global.document.querySelector('[data-dashboard-root]'); }
  function currentNode() { return root()?.dataset.currentNode || ''; }
  function activeView() { return root()?.dataset.view || ''; }
  function childrenOf(nodeId) { return ORG[nodeId]?.children ? Array.from(ORG[nodeId].children) : []; }
  function pathFor(nodeId) {
    var chain = [];
    var cursor = nodeId;
    while (cursor) {
      chain.unshift(cursor);
      cursor = Object.keys(ORG).find(function (id) { return childrenOf(id).includes(cursor); }) || '';
    }
    return chain;
  }
  function setText(selector, value) {
    global.document.querySelectorAll(selector).forEach(function (node) { node.textContent = value; });
  }
  function referral() {
    return global.AmplifonDemoStore?.getState?.().referral || {
      referralId: '待 IT 接口确认', inviterMemberId: '待 IT 接口确认', currentStage: '待 IT 接口确认', rewardStatus: '待 IT 接口确认',
    };
  }
  function renderEvidence() {
    var state = referral();
    var known = {
      referralId: state.referralId || '待 IT 接口确认',
      inviter: state.inviterMemberId === 'MEM-WANG-001' ? '王阿姨' : '待 IT 接口确认',
      stage: state.currentStage || '待 IT 接口确认',
      reward: state.rewardStatus || '待 IT 接口确认',
    };
    setText('[data-referral-id]', known.referralId);
    setText('[data-inviter]', known.inviter);
    setText('[data-stage]', known.stage);
    setText('[data-reward-status]', known.reward);
    setText('[data-dashboard-known-points]', state.rewardStatus === 'ISSUED' ? '500 积分（DemoStore）' : '待 IT 接口确认');
  }
  function renderHierarchy() {
    var container = global.document.querySelector('[data-org-children]');
    var nodeId = currentNode();
    if (!container || activeView() !== 'hq') return;
    container.replaceChildren();
    var children = childrenOf(nodeId);
    if (!children.length) { container.textContent = '当前已到门店；无下一级组织。'; return; }
    children.forEach(function (childId) {
      var child = ORG[childId];
      var button = global.document.createElement('button');
      button.type = 'button'; button.className = 'ops-org-row';
      button.dataset.orgNode = childId; button.dataset.orgLevel = child.level;
      button.innerHTML = '<span>' + child.label + '</span><small>' + child.level + ' · 仅直接子级</small><b>下钻</b>';
      container.append(button);
    });
  }
  function render() {
    var dashboard = root();
    if (!dashboard) return;
    var nodeId = currentNode() || ROOTS[activeView()] || ROOTS.hq;
    var node = ORG[nodeId];
    if (!node) return;
    // Store sessions expose only their authorized store. The organization tree
    // exists solely to validate HQ direct-child drill transitions.
    var path = activeView() === 'store' ? [nodeId] : pathFor(nodeId);
    dashboard.dataset.currentNode = nodeId; dashboard.dataset.currentLevel = node.level;
    dashboard.dataset.scopePath = path.join('/'); dashboard.dataset.drillError = '';
    setText('[data-dashboard-scope]', path.map(function (id) { return ORG[id].label; }).join(' / '));
    setText('[data-dashboard-level]', node.level);
    var breadcrumb = global.document.querySelector('[data-dashboard-breadcrumb]');
    if (breadcrumb) {
      breadcrumb.replaceChildren();
      path.forEach(function (id, index) {
        var crumb = global.document.createElement('button');
        crumb.type = 'button'; crumb.dataset.dashboardBreadcrumbNode = id;
        crumb.textContent = ORG[id].label; crumb.disabled = index === path.length - 1;
        breadcrumb.append(crumb);
      });
    }
    renderHierarchy(); renderEvidence();
  }
  function drillTo(nodeId) {
    var dashboard = root();
    if (!dashboard || activeView() !== 'hq') return error('DASHBOARD_SCOPE_FORBIDDEN');
    if (!childrenOf(currentNode()).includes(nodeId)) { dashboard.dataset.drillError = 'DRILLDOWN_LEVEL_MISMATCH'; return error('DRILLDOWN_LEVEL_MISMATCH'); }
    dashboard.dataset.currentNode = nodeId; render(); return { ok: true, nodeId: nodeId };
  }
  function navigateUp(nodeId) {
    var dashboard = root();
    if (!dashboard || activeView() !== 'hq') return error('DASHBOARD_SCOPE_FORBIDDEN');
    if (!pathFor(currentNode()).includes(nodeId)) return error('DRILLDOWN_LEVEL_MISMATCH');
    dashboard.dataset.currentNode = nodeId; render(); return { ok: true, nodeId: nodeId };
  }
  function setDashboardView(view) {
    var dashboard = root();
    if (!dashboard || view !== activeView()) return error('DASHBOARD_SCOPE_FORBIDDEN');
    dashboard.dataset.currentNode = ROOTS[view]; render(); return { ok: true, view: view };
  }
  function getAllowedChildren(nodeId) { return activeView() === 'hq' ? childrenOf(nodeId) : []; }
  function attach() {
    var dashboard = root();
    if (!dashboard) return;
    dashboard.dataset.currentNode = ROOTS[activeView()] || ROOTS.hq;
    dashboard.addEventListener('click', function (event) {
      var node = event.target.closest('[data-org-node]'); if (node) drillTo(node.dataset.orgNode);
      var crumb = event.target.closest('[data-dashboard-breadcrumb-node]'); if (crumb && !crumb.disabled) navigateUp(crumb.dataset.dashboardBreadcrumbNode);
    });
    global.addEventListener('amplifon-demo-change', renderEvidence); render();
  }
  global.AmplifonOps = Object.assign(global.AmplifonOps || {}, { ORG: ORG, setDashboardView: setDashboardView, drillTo: drillTo, getAllowedChildren: getAllowedChildren });
  if (global.document) {
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', attach);
    else attach();
  }
})(window);
