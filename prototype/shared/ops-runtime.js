/* Desktop dashboard interaction and local scoped-data contract. */
(function attachOpsRuntime(global) {
  'use strict';

  var ORG = Object.freeze({
    CN: Object.freeze({ level: 'HQ', label: '全国', children: Object.freeze(['EAST', 'SOUTH']) }),
    EAST: Object.freeze({ level: 'REGION_GROUP', label: '华东大区', children: Object.freeze(['EAST-1']) }),
    'EAST-1': Object.freeze({ level: 'REGION', label: '上海区域', children: Object.freeze(['SHANGHAI']) }),
    SHANGHAI: Object.freeze({ level: 'CITY', label: '上海市', children: Object.freeze(['STORE-XUHUI-001']) }),
    'STORE-XUHUI-001': Object.freeze({ level: 'STORE', label: '徐汇门店', children: Object.freeze([]) }),
    SOUTH: Object.freeze({ level: 'REGION_GROUP', label: '华南大区（空范围夹具）', children: Object.freeze([]) }),
  });
  var ROOTS = Object.freeze({ hq: 'CN', store: 'STORE-XUHUI-001' });
  var STAGES = Object.freeze(['CREATED', 'SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND', 'ARRIVED', 'TESTED', 'PURCHASED']);

  function error(code) { return { ok: false, code: code }; }
  function root() { return global.document && global.document.querySelector('[data-dashboard-root]'); }
  function currentNode() { return root()?.dataset.currentNode || ''; }
  function activeView() { return root()?.dataset.view || ''; }
  function childrenOf(nodeId) { return ORG[nodeId]?.children ? Array.from(ORG[nodeId].children) : []; }
  function descendantsOf(nodeId) {
    return [nodeId].concat(childrenOf(nodeId).flatMap(descendantsOf));
  }
  function pathFor(nodeId) {
    var chain = []; var cursor = nodeId;
    while (cursor) {
      chain.unshift(cursor);
      cursor = Object.keys(ORG).find(function (id) { return childrenOf(id).includes(cursor); }) || '';
    }
    return chain;
  }
  function setText(selector, value) {
    global.document.querySelectorAll(selector).forEach(function (node) { node.textContent = value; });
  }
  function state() { return global.AmplifonDemoStore?.getState?.() || {}; }
  function stageAtLeast(stage, threshold) { return STAGES.indexOf(stage) >= STAGES.indexOf(threshold); }
  function inviterName(memberId) { return memberId === 'MEM-WANG-001' ? '王阿姨' : '待 IT 接口确认'; }
  function scopedRecords(nodeId) {
    var referral = state().referral;
    if (!referral?.referralId || !referral.storeId || !descendantsOf(nodeId).includes(referral.storeId)) return [];
    return [referral];
  }
  function modelFor(nodeId) {
    var records = scopedRecords(nodeId);
    var referral = records[0];
    var pointsEntry = referral && state().points?.transactions?.find(function (entry) {
      return entry?.referralId === referral.referralId && (entry.type === 'referral_reward' || entry.reason === 'referral_reward');
    });
    return {
      records: records,
      count: records.length,
      stage: referral?.currentStage || '待 IT 接口确认',
      rewardStatus: referral?.rewardStatus || '待 IT 接口确认',
      rewardPoints: pointsEntry?.points ?? null,
      funnel: {
        invite: records.filter(function (record) { return stageAtLeast(record.currentStage, 'CREATED'); }).length,
        bind: records.filter(function (record) { return stageAtLeast(record.currentStage, 'BOUND'); }).length,
        test: records.filter(function (record) { return stageAtLeast(record.currentStage, 'TESTED'); }).length,
        purchase: records.filter(function (record) { return stageAtLeast(record.currentStage, 'PURCHASED'); }).length,
      },
    };
  }
  function renderMetrics(model, node) {
    setText('[data-dashboard-kpi="record-count"]', String(model.count));
    setText('[data-dashboard-kpi="stage"]', model.stage);
    setText('[data-dashboard-kpi="reward-status"]', model.rewardStatus);
    setText('[data-dashboard-kpi="reward-points"]', model.rewardPoints === null ? '待 IT 接口确认' : String(model.rewardPoints) + ' 积分（DemoStore）');
    setText('[data-dashboard-kpi="level"]', node.level);
    setText('[data-dashboard-kpi="followup"]', '待 IT 接口确认');
    Object.entries(model.funnel).forEach(function (entry) {
      var stage = entry[0]; var value = entry[1];
      setText('[data-dashboard-funnel-value="' + stage + '"]', String(value));
      global.document.querySelectorAll('[data-dashboard-funnel-bar="' + stage + '"]').forEach(function (bar) { bar.style.width = value ? '100%' : '0%'; });
    });
  }
  function cell(text, attribute) {
    var node = global.document.createElement('td');
    if (attribute) node.dataset[attribute] = '';
    node.textContent = text;
    return node;
  }
  function renderEvidence(model, scopeLabel) {
    var body = global.document.querySelector('[data-evidence-body]');
    if (!body) return;
    body.replaceChildren();
    if (!model.records.length) {
      var empty = global.document.createElement('tr');
      var emptyCell = global.document.createElement('td');
      emptyCell.colSpan = 5; emptyCell.className = 'ops-empty-evidence';
      emptyCell.textContent = '当前范围无本地推荐记录；聚合数据待 IT 接口确认。';
      empty.append(emptyCell); body.append(empty); return;
    }
    model.records.forEach(function (record) {
      var row = global.document.createElement('tr');
      row.dataset.evidenceReferralId = record.referralId;
      row.append(
        cell(record.referralId, 'referralId'),
        cell(inviterName(record.inviterMemberId), 'inviter'),
        cell(record.currentStage, 'stage'),
        cell(record.rewardStatus, 'rewardStatus'),
        cell(scopeLabel, 'dashboardScope'),
      );
      body.append(row);
    });
  }
  function renderHierarchy() {
    var container = global.document.querySelector('[data-org-children]');
    if (!container || activeView() !== 'hq') return;
    container.replaceChildren();
    var children = childrenOf(currentNode());
    if (!children.length) { container.textContent = '当前已到叶节点；无下一级组织。'; return; }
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
    var dashboard = root(); if (!dashboard) return;
    var nodeId = currentNode() || ROOTS[activeView()] || ROOTS.hq;
    var node = ORG[nodeId]; if (!node) return;
    var path = activeView() === 'store' ? [nodeId] : pathFor(nodeId);
    var scopeLabel = path.map(function (id) { return ORG[id].label; }).join(' / ');
    var model = modelFor(nodeId);
    dashboard.dataset.currentNode = nodeId; dashboard.dataset.currentLevel = node.level;
    dashboard.dataset.scopePath = path.join('/'); dashboard.dataset.dashboardRecordCount = String(model.count);
    dashboard.dataset.drillError = '';
    setText('[data-dashboard-scope]', scopeLabel);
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
    renderMetrics(model, node); renderEvidence(model, scopeLabel); renderHierarchy();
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
    var dashboard = root(); if (!dashboard) return;
    dashboard.dataset.currentNode = ROOTS[activeView()] || ROOTS.hq;
    dashboard.addEventListener('click', function (event) {
      var node = event.target.closest('[data-org-node]'); if (node) drillTo(node.dataset.orgNode);
      var crumb = event.target.closest('[data-dashboard-breadcrumb-node]'); if (crumb && !crumb.disabled) navigateUp(crumb.dataset.dashboardBreadcrumbNode);
    });
    global.addEventListener('amplifon-demo-change', render); render();
  }
  global.AmplifonOps = Object.assign(global.AmplifonOps || {}, {
    ORG: ORG, setDashboardView: setDashboardView, drillTo: drillTo, getAllowedChildren: getAllowedChildren,
  });
  if (global.document) {
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', attach);
    else attach();
  }
})(window);
