/* Dependency-free desktop operations shell for file:// review pages. */
(function attachOpsShell(global) {
  const navigation = Object.freeze([
    Object.freeze({ id: 'dashboard', label: '运营看板', href: 'pc-dashboard-01.html' }),
    Object.freeze({ id: 'store', label: '门店工作台', href: 'pc-store-01.html' }),
    Object.freeze({ id: 'exception', label: '异常处理', href: 'pc-exception-01.html' }),
  ]);
  const stateContractFields = Object.freeze(['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']);
  const stateContractLabels = Object.freeze({ message: '用户文案', nextAction: '下一步', sot: '事实源（SoT）', event: '状态事件', evidence: '证据', tracking: '埋点口径' });
  const dashboardViewContract = Object.freeze({
    scopes: Object.freeze(['HQ', 'STORE']),
    levels: Object.freeze(['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE']),
    defaultAllowedScopes: Object.freeze(['HQ', 'STORE']),
  });
  const actionFeedback = Object.freeze({
    refresh: '已记录刷新动作；数据源与刷新事件待确认。',
    reload: '已记录重新加载动作；数据源与刷新事件待确认。',
    retry: '已记录重试动作；外部系统与事件待确认。',
    'export-excel': '已生成 Phase 1 Excel 导出反馈；字段、权限与导出审计待确认。',
    'generate-monthly-report': '已记录月度经营报告生成动作；数据源、生成结果与审计字段待确认。',
    'manual-review': '已转入人工复核；处理角色、权限和审计字段待确认。',
    'submit-bind': '已提交补绑申请；未声称写入 CRM 或 SCRM，接口与结果待确认。',
    'open-exception': '已打开异常处理视图；原因码与权限待确认。',
  });
  const actionStateTargets = Object.freeze({ refresh: 'loading', reload: 'loading', retry: 'loading' });
  global.AMPLIFON_OPS_SHELL = Object.freeze({ navigation, stateContractFields, actionFeedback, dashboardViewContract });
  if (!global.document) return;

  const css = `
    :root { --ops-layout-max: 1440px; --ops-compact-width: 1024px; }
    body { background: #e9e5df; }
    .ops-shell { display: grid; grid-template-columns: 240px minmax(0, 1fr); width: min(var(--ops-layout-max), 100%); min-height: 100vh; margin: 0 auto; background: var(--care-bg); box-shadow: 0 18px 48px rgb(23 23 23 / 14%); }
    .ops-sidebar { position: sticky; top: 0; height: 100vh; padding: var(--space-6) var(--space-4); color: #fff; background: #2b2725; }
    .ops-brand { margin: 0 0 var(--space-6); font-size: var(--font-section); line-height: 1.3; }
    .ops-role { margin: 0 0 var(--space-5); color: #ded7d2; font-size: var(--font-support); line-height: 1.5; }
    .ops-nav { display: grid; gap: var(--space-2); }
    .ops-nav a { display: flex; align-items: center; min-height: var(--control-height); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); color: #f7f5f2; font-size: var(--font-control); font-weight: 700; text-decoration: none; }
    .ops-nav a[aria-current="page"] { color: #fff; background: var(--amplifon-red); }
    .ops-main { min-width: 0; }
    .ops-topbar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); min-height: 72px; padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--line); background: var(--surface); }
    .ops-topbar a { display: inline-flex; align-items: center; min-height: var(--control-height); color: var(--text-main); font-size: var(--font-support); font-weight: 700; text-decoration: none; }
    .ops-topbar span { color: var(--text-muted); font-size: var(--font-support); }
    .ops-workbench { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: var(--space-4); padding: var(--space-4); }
    .ops-stage { min-width: 0; }
    .ops-evidence { display: grid; align-content: start; gap: var(--space-4); }
    .ops-evidence__panel { padding: var(--space-4); border: 1px solid var(--line); border-radius: var(--radius-md); background: var(--surface); box-shadow: var(--shadow-card); }
    .ops-evidence h2 { margin: 0 0 var(--space-3); font-size: var(--font-section); }
    .ops-state-switcher { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .ops-state-switcher button { min-height: var(--control-height); padding: var(--space-2) var(--space-3); border: 1px solid var(--line); border-radius: var(--radius-sm); color: var(--text-main); background: #fff; font-size: var(--font-support); font-weight: 700; cursor: pointer; }
    .ops-state-switcher button[aria-pressed="true"] { border-color: var(--amplifon-red); color: #fff; background: var(--amplifon-red); }
    .ops-contract, .ops-criteria-list { display: grid; gap: var(--space-2); margin: 0; padding: 0; }
    .ops-contract div, .ops-criteria-list li { padding: var(--space-3); border-radius: var(--radius-sm); background: #f4f1ed; }
    .ops-contract dt, .ops-criteria-list b { display: block; font-size: var(--font-support); font-weight: 800; }
    .ops-contract dd, .ops-criteria-list span { display: block; margin: var(--space-1) 0 0; color: var(--text-muted); font-size: var(--font-support); line-height: 1.5; }
    .ops-criteria-list { list-style: none; }
    .ops-feedback { margin: 0 0 var(--space-4); padding: var(--space-3) var(--space-4); border-left: 4px solid var(--success); border-radius: var(--radius-sm); color: #155c37; background: var(--success-bg); font-size: var(--font-body); font-weight: 700; line-height: 1.5; }
    .ops-feedback[hidden], [data-state-view][hidden] { display: none !important; }
    @media (max-width: 1440px) {
      .ops-shell { width: 100%; }
      .ops-workbench { grid-template-columns: minmax(0, 1fr) 304px; }
    }
    @media (max-width: 1024px) {
      .ops-shell { grid-template-columns: 1fr; }
      .ops-sidebar { position: static; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: var(--space-4); height: auto; padding: var(--space-3) var(--space-4); }
      .ops-brand, .ops-role { margin: 0; }
      .ops-role { display: none; }
      .ops-nav { display: flex; justify-content: flex-end; }
      .ops-workbench { grid-template-columns: 1fr; }
      .ops-evidence { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ops-evidence__panel:last-child { grid-column: 1 / -1; }
    }
    @media (max-width: 700px) {
      .ops-sidebar { grid-template-columns: 1fr; }
      .ops-nav { justify-content: stretch; overflow-x: auto; }
      .ops-nav a { white-space: nowrap; }
      .ops-topbar { padding-inline: var(--space-4); }
      .ops-topbar span { display: none; }
      .ops-workbench { padding: 0; }
      .ops-evidence { grid-template-columns: 1fr; padding: var(--space-4); }
      .ops-evidence__panel:last-child { grid-column: auto; }
    }
    @media (max-width: 820px) {
      body { overflow-x: hidden; }
      .ops-shell { min-width: 0; max-width: 100%; grid-template-columns: 1fr; overflow-x: hidden; }
      .ops-main, .ops-workbench, .ops-stage, .ops-evidence, .ops-evidence__panel { min-width: 0; max-width: 100%; }
      .ops-workbench { min-width: 0; grid-template-columns: 1fr; padding: var(--space-3); }
      .ops-topbar > *, .ops-evidence__panel > * { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
    }
    @media (max-width: 600px) {
      .ops-sidebar { grid-template-columns: 1fr; min-width: 0; max-width: 100%; padding: var(--space-3); }
      .ops-nav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-1); overflow: visible; }
      .ops-nav a { justify-content: center; min-width: 0; padding-inline: var(--space-1); white-space: normal; text-align: center; overflow-wrap: anywhere; }
      .ops-topbar { flex-wrap: wrap; min-width: 0; max-width: 100%; padding-inline: var(--space-3); }
      .ops-workbench { padding: 0; }
      .ops-evidence { grid-template-columns: 1fr; padding: var(--space-3); }
      .ops-evidence__panel:last-child { grid-column: auto; }
    }
  `;

  function element(tag, className, text) {
    const node = global.document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function installDashboardRuntime(root) {
    if (root.id !== 'PC-DASHBOARD-01') return;
    const levels = dashboardViewContract.levels;
    const levelLabels = Object.freeze({ GLOBAL: '全国', REGION: '大区', AREA: '区域', CITY: '城市', STORE: '门店' });
    const parameters = new URL(global.location.href).searchParams;
    const requestedScopes = (parameters.get('allowed-scopes') ?? '').split(',').map((value) => value.trim()).filter((value) => dashboardViewContract.scopes.includes(value));
    const allowedScopes = requestedScopes.length ? [...new Set(requestedScopes)] : [...dashboardViewContract.defaultAllowedScopes];
    const initialScope = allowedScopes.includes('HQ') ? 'HQ' : 'STORE';
    const initialLevelIndex = initialScope === 'HQ' ? 0 : levels.length - 1;
    const breadcrumb = root.querySelector('[data-dashboard-breadcrumb]');
    const evidence = new Map([...root.querySelectorAll('[data-dashboard-evidence]')].map((node) => [node.dataset.dashboardEvidence, node]));
    const restrictedControls = [...root.querySelectorAll('[data-dashboard-control]')];
    const hierarchyBody = root.querySelector('[data-dashboard-hierarchy-body]');
    const funnelContexts = [...root.querySelectorAll('[data-funnel-field="context"]')];
    const feedback = root.querySelector('.ops-feedback');
    const screen = global.AMPLIFON_TRACEABILITY?.screens?.find((item) => item.screenId === root.id);
    const canonicalStates = new Map((screen?.states ?? []).map((item) => [item.stateId, item]));
    const state = { scope: initialScope, levelIndex: initialLevelIndex };
    const rejectedActions = new Set();
    const pathFor = (index) => levels.slice(0, index + 1).join('/');
    const canonicalStateId = () => state.scope === 'STORE' ? 'STORE_VIEW' : (state.levelIndex === levels.length - 1 ? 'STORE-LEAF' : 'HQ_VIEW');
    const reject = (action, message) => {
      rejectedActions.add(action);
      root.dataset.dashboardPermissionResult = 'rejected';
      root.dataset.dashboardRejectedActions = [...rejectedActions].join(',');
      if (feedback) {
        feedback.textContent = message;
        feedback.hidden = false;
      }
    };
    const renderHierarchy = () => {
      if (!hierarchyBody) return;
      hierarchyBody.replaceChildren();
      const canDrill = state.scope === 'HQ' && state.levelIndex < levels.length - 1;
      if (!canDrill) {
        const row = element('tr');
        row.dataset.dashboardNoChildren = '';
        const cell = element('td', '', '已到门店层级，无下一级组织。组织名称与归属：待确认。');
        cell.colSpan = 5;
        row.append(cell);
        hierarchyBody.append(row);
        return;
      }
      const nextLevel = levels[state.levelIndex + 1];
      const row = element('tr');
      row.dataset.dashboardChildRow = '';
      row.dataset.hierarchyLevel = nextLevel;
      row.dataset.hierarchyPath = pathFor(state.levelIndex + 1);
      row.append(
        element('td', '', levelLabels[nextLevel]),
        element('td', '', '待确认'),
        element('td', '', '待确认'),
        element('td', '', '待确认'),
      );
      const actionCell = element('td');
      const drill = element('button', '', '下钻');
      drill.type = 'button';
      drill.dataset.action = 'drill-hierarchy';
      drill.dataset.dashboardAction = 'drill-down';
      drill.dataset.drillTarget = nextLevel;
      actionCell.append(drill);
      row.append(actionCell);
      hierarchyBody.append(row);
    };
    const render = () => {
      const level = levels[state.levelIndex];
      const path = pathFor(state.levelIndex);
      const isStore = state.scope === 'STORE';
      const stateId = canonicalStateId();
      const stateEvidence = canonicalStates.get(stateId);
      root.dataset.dashboardView = state.scope;
      root.dataset.hierarchyLevel = level;
      root.dataset.hierarchyPath = path;
      root.dataset.dashboardAllowedScopes = allowedScopes.join(',');
      root.dataset.dashboardStateId = stateId;
      root.dataset.dashboardScopeLock = String(isStore);
      root.dataset.dashboardDrillEnabled = String(!isStore && state.levelIndex < levels.length - 1);
      if (breadcrumb) breadcrumb.textContent = path.split('/').join(' / ') + '（当前范围：待确认）';
      for (const [field, node] of evidence) node.textContent = stateEvidence?.[field] || `待确认：${stateId}.${field}`;
      for (const context of funnelContexts) context.textContent = `${state.scope} / ${level}（当前层级上下文；组织名称待确认）`;
      renderHierarchy();
      for (const control of restrictedControls) {
        const storeHidden = isStore && ['hierarchy-selector', 'cross-store-selector', 'hq-summary', 'unauthorized-entry'].includes(control.dataset.dashboardControl);
        control.hidden = storeHidden;
        control.setAttribute('aria-hidden', String(storeHidden));
      }
      for (const control of root.querySelectorAll('[data-dashboard-action]')) {
        const action = control.dataset.dashboardAction;
        const requestedScope = action === 'select-hq' ? 'HQ' : (action === 'select-store' ? 'STORE' : '');
        const unauthorized = requestedScope && !allowedScopes.includes(requestedScope);
        if (requestedScope) {
          control.hidden = unauthorized;
          control.setAttribute('aria-hidden', String(unauthorized));
        }
        const disabled = unauthorized || (action === 'drill-down' && (isStore || state.levelIndex === levels.length - 1)) || (action === 'breadcrumb-up' && (isStore || state.levelIndex === 0));
        control.disabled = disabled;
        control.setAttribute('aria-disabled', String(disabled));
      }
    };
    const transition = (action, control) => {
      if (!['select-hq', 'select-store', 'drill-down', 'breadcrumb-up', 'reset-context'].includes(action)) {
        reject(action || 'unknown', '不支持跳级或未知范围动作；已保留当前授权范围。');
        return;
      }
      const requestedScope = action === 'select-hq' ? 'HQ' : (action === 'select-store' ? 'STORE' : '');
      if (requestedScope && !allowedScopes.includes(requestedScope)) {
        reject(action, '当前会话无权切换到该视角；已保留登录授权范围，权限事实源待确认。');
        return;
      }
      if ((action === 'drill-down' || action === 'breadcrumb-up') && state.scope !== 'HQ') {
        reject(action, '门店会话锁定当前门店，不提供组织下钻、跨店或总部入口。');
        return;
      }
      if (action === 'drill-down') {
        const requestedTarget = control?.dataset.drillTarget;
        const expectedTarget = levels[state.levelIndex + 1];
        if (requestedTarget && requestedTarget !== expectedTarget) {
          root.dataset.dashboardDrillResult = 'mismatch';
          root.dataset.dashboardDrillFeedback = 'visible';
          if (feedback) {
            feedback.textContent = '下钻目标与当前层级不一致；已保留当前授权范围，具体范围待确认。';
            feedback.hidden = false;
          }
          return;
        }
        root.dataset.dashboardDrillResult = 'accepted';
        delete root.dataset.dashboardDrillFeedback;
      }
      if (action === 'select-hq') { state.scope = 'HQ'; state.levelIndex = 0; }
      if (action === 'select-store') { state.scope = 'STORE'; state.levelIndex = levels.length - 1; }
      if (action === 'drill-down' && state.scope === 'HQ' && state.levelIndex < levels.length - 1) state.levelIndex += 1;
      if (action === 'breadcrumb-up' && state.scope === 'HQ' && state.levelIndex > 0) state.levelIndex -= 1;
      if (action === 'reset-context') { state.scope = initialScope; state.levelIndex = initialLevelIndex; }
      root.dataset.dashboardPermissionResult = 'accepted';
      render();
    };
    root.addEventListener('click', (event) => {
      const control = event.target.closest('[data-dashboard-action]');
      if (control && !control.disabled) transition(control.dataset.dashboardAction, control);
    });
    render();
    const actions = parameters.get('dashboard-actions');
    if (actions) actions.split(',').filter(Boolean).forEach((action) => transition(action));
  }

  function downloadExcelTemplate() {
    const rows = [
      ['漏斗节点', '定义', '事件', '数据源'],
      ['邀请', '口径待确认', '事件待确认', '数据源待确认'],
      ['绑定', '口径待确认', '事件待确认', 'CRM/SCRM 待确认'],
      ['测听', '口径待确认', '事件待确认', 'YS 待确认'],
      ['购机', '口径待确认', '事件待确认', 'CRM/YS 待确认'],
    ];
    const table = rows.map((row, rowIndex) => `<tr>${row.map((value) => `<${rowIndex === 0 ? 'th' : 'td'}>${value}</${rowIndex === 0 ? 'th' : 'td'}>`).join('')}</tr>`).join('');
    const workbook = `<html><head><meta charset="utf-8"></head><body><table>${table}</table></body></html>`;
    const download = element('a');
    download.href = `data:application/vnd.ms-excel;charset=utf-8,${encodeURIComponent(workbook)}`;
    download.download = 'amplifon-operations-export.xls';
    download.hidden = true;
    global.document.body.append(download);
    download.click();
    download.remove();
  }

  function init() {
    const root = global.document.querySelector('main[data-screen-id][data-shell-navigation="ops-navigation"]');
    if (!root) return;
    const originalParent = root.parentNode;
    const traceability = global.AMPLIFON_TRACEABILITY;
    const screen = traceability?.screens?.find((item) => item.screenId === root.dataset.screenId);
    global.document.title = `${screen?.title ?? root.dataset.screenId} · Amplifon Operations`;
    const style = element('style');
    style.dataset.opsShellStyles = '';
    style.textContent = css;
    global.document.head.append(style);

    const shell = element('div', 'ops-shell');
    const sidebar = element('aside', 'ops-sidebar');
    sidebar.append(element('h1', 'ops-brand', 'Amplifon 运营工作台'), element('p', 'ops-role', '角色：运营 / 门店 / IT 审计，权限待确认'));
    const nav = element('nav', 'ops-nav');
    nav.setAttribute('aria-label', '运营主导航');
    for (const item of navigation) {
      const link = element('a', '', item.label);
      link.href = item.href;
      link.dataset.opsNavId = item.id;
      if (item.id === root.dataset.activeOps) link.setAttribute('aria-current', 'page');
      nav.append(link);
    }
    sidebar.append(nav);

    const main = element('div', 'ops-main');
    const topbar = element('header', 'ops-topbar');
    const back = element('a', '', '← 返回设计追溯画布');
    back.href = '../index.html';
    topbar.append(back, element('span', '', `${root.dataset.screenId} · 独立 file:// 页面`));
    const workbench = element('div', 'ops-workbench');
    const stage = element('div', 'ops-stage');
    const feedback = element('p', 'ops-feedback');
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    feedback.hidden = true;
    root.insertBefore(feedback, root.querySelector('.screen-stage'));

    const evidence = element('aside', 'ops-evidence');
    evidence.setAttribute('aria-label', '状态、证据与验收口径');
    const statePanel = element('section', 'ops-evidence__panel');
    statePanel.append(element('h2', '', '状态覆盖'));
    const switcher = element('div', 'ops-state-switcher');
    switcher.setAttribute('role', 'group');
    switcher.setAttribute('aria-label', '切换页面状态');
    const views = [...root.querySelectorAll('[data-state-view]')];
    const buttons = [];

    const contractPanel = element('section', 'ops-evidence__panel');
    contractPanel.setAttribute('data-state-contract-panel', '');
    contractPanel.append(element('h2', '', '当前状态证据'));
    const contractId = element('p');
    const contractList = element('dl', 'ops-contract');
    const contractValues = {};
    for (const field of stateContractFields) {
      const row = element('div');
      const term = element('dt', '', stateContractLabels[field]);
      const value = element('dd');
      value.setAttribute('data-state-contract-field', field);
      contractValues[field] = value;
      row.append(term, value);
      contractList.append(row);
    }
    contractPanel.append(contractId, contractList);

    function selectState(stateId) {
      for (const view of views) view.hidden = view.dataset.stateView !== stateId;
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.stateTarget === stateId));
      root.dataset.currentState = stateId;
      const stateContract = screen?.states?.find((item) => item.stateId === stateId);
      contractPanel.hidden = !stateContract;
      if (stateContract) {
        contractId.textContent = `${stateContract.stateId} · ${stateContract.label}`;
        for (const field of stateContractFields) contractValues[field].textContent = stateContract[field];
      }
    }
    for (const view of views) {
      const button = element('button', '', screen?.states?.find((item) => item.stateId === view.dataset.stateView)?.label ?? view.dataset.stateView);
      button.type = 'button';
      button.dataset.stateTarget = view.dataset.stateView;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => selectState(view.dataset.stateView));
      buttons.push(button);
      switcher.append(button);
    }
    statePanel.append(switcher);

    const criteriaPanel = element('section', 'ops-evidence__panel');
    criteriaPanel.append(element('h2', '', 'Criteria 侧栏'));
    const criteriaList = element('ul', 'ops-criteria-list');
    for (const criterionId of screen?.criteria ?? []) {
      const criterion = traceability?.criteria?.find((item) => item.criterionId === criterionId);
      const item = element('li');
      item.append(element('b', '', criterionId), element('span', '', criterion?.acceptance ?? '待确认：验收口径'));
      criteriaList.append(item);
    }
    criteriaPanel.append(criteriaList);
    evidence.append(statePanel, contractPanel, criteriaPanel);

    root.addEventListener('click', (event) => {
      const control = event.target.closest('[data-action]');
      if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
      const action = control.dataset.action;
      if (action === 'export-excel' && new URL(global.location.href).searchParams.get('selftest') !== '1') downloadExcelTemplate();
      feedback.textContent = control.dataset.feedback || actionFeedback[action] || '已记录动作；外部系统、权限与审计证据待确认。';
      feedback.hidden = false;
      const nextState = control.dataset.nextState || actionStateTargets[action];
      if (nextState && views.some((view) => view.dataset.stateView === nextState)) selectState(nextState);
    });

    workbench.append(stage, evidence);
    main.append(topbar, workbench);
    originalParent.insertBefore(shell, root);
    stage.append(root);
    shell.append(sidebar, main);
    const parameters = new URL(global.location.href).searchParams;
    const requested = parameters.get('state');
    const initial = views.some((view) => view.dataset.stateView === requested) ? requested : 'default';
    selectState(initial);
    installDashboardRuntime(root);
    if (parameters.get('selftest') === '1') {
      const activeView = views.find((view) => view.dataset.stateView === initial);
      const requestedAction = parameters.get('action');
      const selector = requestedAction ? `[data-action="${requestedAction}"]` : '[data-action="refresh"], [data-action="reload"], [data-action="retry"]';
      const control = activeView?.querySelector(selector);
      const expectedState = control ? (control.dataset.nextState || actionStateTargets[control.dataset.action] || initial) : '';
      if (control) control.click();
      if (parameters.get('hierarchy-drill') === '1') {
        const requestedTarget = parameters.get('hierarchy-drill-target');
        const hierarchyControl = root.querySelector('.ops-hierarchy-table [data-dashboard-action="drill-down"]');
        if (hierarchyControl && requestedTarget) hierarchyControl.dataset.drillTarget = requestedTarget;
        hierarchyControl?.click();
      }
      root.setAttribute('data-selftest-action', control?.dataset.action ?? 'missing');
      root.setAttribute('data-selftest-feedback', feedback.hidden ? 'missing' : 'visible');
      root.setAttribute('data-selftest-state-transition', expectedState && root.dataset.currentState === expectedState ? 'pass' : 'fail');
      const kpiStrip = root.querySelector('[data-dashboard-module="kpi-strip"]');
      const stateEvidence = root.querySelector('[data-dashboard-state-evidence]');
      const kpiRect = kpiStrip?.getBoundingClientRect();
      const evidenceRect = stateEvidence?.getBoundingClientRect();
      const columns = kpiStrip ? global.getComputedStyle(kpiStrip).gridTemplateColumns.split(/\s+/).filter(Boolean).length : 0;
      root.setAttribute('data-selftest-viewport', `${global.innerWidth}x${global.innerHeight}`);
      root.setAttribute('data-selftest-kpi-columns', String(columns));
      root.setAttribute('data-selftest-kpi-first-viewport', String(Boolean(kpiRect && kpiRect.top >= 0 && kpiRect.bottom <= global.innerHeight)));
      root.setAttribute('data-selftest-kpi-precedes-evidence', String(Boolean(kpiRect && evidenceRect && kpiRect.top < evidenceRect.top)));
      root.setAttribute('data-selftest-kpi-geometry', kpiRect && evidenceRect ? `${Math.round(kpiRect.top)}:${Math.round(kpiRect.bottom)}:${Math.round(evidenceRect.top)}` : 'missing');
    }
  }

  if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}(typeof window !== 'undefined' ? window : globalThis));
