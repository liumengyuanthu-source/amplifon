/* Desktop dashboard interaction and local scoped-data contract. */
(function attachOpsRuntime(global) {
  'use strict';

  var hierarchy = global.AmplifonOrganizationHierarchy;
  if (!hierarchy) throw new Error('ORGANIZATION_HIERARCHY_REQUIRED');
  var ORG = hierarchy.nodes;
  var ROOTS = hierarchy.roots;
  var STAGES = Object.freeze(['CREATED', 'SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND', 'ARRIVED', 'TESTED', 'PURCHASED']);
  var LEVEL_NODES = Object.freeze({ HQ: 'CN', REGION: 'EAST', CITY: 'SHANGHAI', STORE: 'STORE-XUHUI-001' });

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
  function inviteeName(record) { return record?.inviteeDisplaySalutation || record?.inviteeWechatNickname || '待 IT 接口确认'; }
  function hasAppointmentReceipt(record) {
    return (state().analytics?.events || []).some(function (event) {
      return event?.referralId === record.referralId && event?.eventCode === 'referral_appointment_submitted';
    });
  }
  function scopedRecords(nodeId) {
    var referral = state().referral;
    if (!referral?.referralId || !referral.storeId || !descendantsOf(nodeId).includes(referral.storeId)) return [];
    return [referral];
  }
  function modelFor(nodeId) {
    var records = scopedRecords(nodeId);
    var total = records.length;
    var appointment = records.filter(hasAppointmentReceipt).length;
    var arrival = records.filter(function (record) { return stageAtLeast(record.currentStage, 'ARRIVED'); }).length;
    var test = records.filter(function (record) { return stageAtLeast(record.currentStage, 'TESTED'); }).length;
    var purchase = records.filter(function (record) { return stageAtLeast(record.currentStage, 'PURCHASED'); }).length;
    return {
      records: records,
      count: total,
      metrics: { referral: total, appointment: appointment, arrival: arrival, test: test, purchase: purchase },
    };
  }
  function renderMetrics(model) {
    Object.entries(model.metrics).forEach(function (entry) {
      setText('[data-dashboard-kpi="' + entry[0] + '"]', String(entry[1]));
    });
    ['appointment', 'arrival', 'test', 'purchase'].forEach(function (key) {
      var rate = model.metrics.referral ? Math.round(model.metrics[key] / model.metrics.referral * 100) + '%' : '0%';
      setText('[data-dashboard-rate="' + key + '"]', rate);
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
      emptyCell.colSpan = 9; emptyCell.className = 'ops-empty-evidence';
      emptyCell.textContent = '当前筛选范围无推荐记录。';
      empty.append(emptyCell); body.append(empty); return;
    }
    model.records.forEach(function (record) {
      var row = global.document.createElement('tr');
      row.dataset.evidenceReferralId = record.referralId;
      row.dataset.currentStage = record.currentStage;
      row.dataset.rewardStatus = record.rewardStatus;
      row.append(
        cell(record.referralId, 'referralId'),
        cell(inviterName(record.inviterMemberId), 'inviter'),
        cell(inviteeName(record), 'invitee'),
        cell('微信好友', 'channel'),
        cell(hasAppointmentReceipt(record) ? '已预约' : '未提交', 'appointment'),
        cell(stageAtLeast(record.currentStage, 'ARRIVED') ? '已进店' : '待进店', 'arrival'),
        cell(stageAtLeast(record.currentStage, 'TESTED') ? '已测听' : '待测听', 'test'),
        cell(stageAtLeast(record.currentStage, 'PURCHASED') ? '已购机' : '待购机', 'purchase'),
        cell(scopeLabel, 'dashboardScope'),
      );
      body.append(row);
    });
  }
  function detailRecords(model) {
    var stage = global.document.querySelector('[data-dashboard-filter="stage"]')?.value || 'all';
    var channel = global.document.querySelector('[data-dashboard-filter="channel"]')?.value || 'all';
    var tier = global.document.querySelector('[data-dashboard-filter="tier"]')?.value || 'all';
    return model.records.filter(function (record) {
      if (stage !== 'all' && record.currentStage !== stage) return false;
      if (channel !== 'all' && channel !== 'WECHAT_FRIEND') return false;
      if (tier !== 'all' && tier !== 'GOLD') return false;
      return true;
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
    global.document.querySelectorAll('[data-dashboard-scope-tab]').forEach(function (tab) {
      tab.setAttribute('aria-pressed', String(tab.dataset.dashboardScopeTab === node.level));
    });
    renderMetrics(model);
    renderEvidence(Object.assign({}, model, { records: detailRecords(model) }), scopeLabel);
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
  function selectLevel(level) {
    var dashboard = root();
    if (!dashboard) return error('DASHBOARD_SCOPE_FORBIDDEN');
    if (activeView() === 'store' && level !== 'STORE') return error('DASHBOARD_SCOPE_FORBIDDEN');
    var nodeId = activeView() === 'store' ? ROOTS.store : LEVEL_NODES[level];
    if (!nodeId) return error('DASHBOARD_LEVEL_UNKNOWN');
    dashboard.dataset.currentNode = nodeId; render(); return { ok: true, nodeId: nodeId, level: level };
  }
  function getAllowedChildren(nodeId) { return activeView() === 'hq' ? childrenOf(nodeId) : []; }
  function attach() {
    var dashboard = root(); if (!dashboard) return;
    dashboard.dataset.currentNode = ROOTS[activeView()] || ROOTS.hq;
    dashboard.dataset.currentPeriod = 'week';
    dashboard.addEventListener('click', function (event) {
      var node = event.target.closest('[data-org-node]'); if (node) drillTo(node.dataset.orgNode);
      var crumb = event.target.closest('[data-dashboard-breadcrumb-node]'); if (crumb && !crumb.disabled) navigateUp(crumb.dataset.dashboardBreadcrumbNode);
      var scopeTab = event.target.closest('[data-dashboard-scope-tab]'); if (scopeTab) selectLevel(scopeTab.dataset.dashboardScopeTab);
      var period = event.target.closest('[data-dashboard-period]');
      if (period) {
        dashboard.dataset.currentPeriod = period.dataset.dashboardPeriod;
        global.document.querySelectorAll('[data-dashboard-period]').forEach(function (button) {
          button.setAttribute('aria-pressed', String(button === period));
        });
      }
    });
    dashboard.addEventListener('change', function (event) {
      if (event.target.closest('[data-dashboard-filter]')) render();
    });
    global.addEventListener('amplifon-demo-change', render); render();
  }
  global.AmplifonOps = Object.assign(global.AmplifonOps || {}, {
    ORG: ORG, hierarchyLevels: hierarchy.levels, hierarchyContractId: hierarchy.contractId,
    setDashboardView: setDashboardView, selectLevel: selectLevel, drillTo: drillTo, getAllowedChildren: getAllowedChildren,
  });
  if (global.document) {
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', attach);
    else attach();
  }
})(window);
