/* Shared, dependency-free shell for canonical mini-program pages. */
(function attachPageShell(global) {
  const navigation = Object.freeze({
    tabs: Object.freeze([
      Object.freeze({ id: 'home', label: '首页', icon: '⌂', href: 'mp-home-01.html' }),
      Object.freeze({ id: 'service', label: '服务', icon: '◎', href: 'mp-service-01.html' }),
      Object.freeze({ id: 'benefits', label: '权益', icon: '◇', href: 'mp-benefits-01.html' }),
      Object.freeze({ id: 'my', label: '我的', icon: '○', href: 'mp-my-01.html' }),
    ]),
    memberCode: Object.freeze({ label: '会员码', href: 'mp-member-code-01.html', selfScreenId: 'MP-MEMBER-CODE-01' }),
  });

  const stateLabels = Object.freeze({
    default: '默认', loading: '加载中', empty: '空状态', success: '成功', error: '错误',
    unavailable: '暂不可用', 'manual-fallback': '人工兜底', 'has-status': '有服务状态',
    'no-record': '无记录', 'stale-data': '数据延迟', 'store-contact-fallback': '联系门店兜底',
    available: '可用', 'near-available': '即将可用', expired: '已过期', used: '已使用',
    'temporarily-unavailable': '暂不可用', 'permission-denied': '权限被拒绝', offline: '离线',
  });

  const stateContractFields = Object.freeze(['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']);
  const stateContractLabels = Object.freeze({
    message: '用户文案', nextAction: '下一步', sot: '事实源（SoT）', event: '状态事件', evidence: '证据', tracking: '埋点口径',
  });
  const actionFeedback = Object.freeze({
    'contact-store': '已记录联系门店动作；联系渠道与 SoT 待确认。',
    'contact-professional': '已记录联系专业人员动作；联系渠道与 SoT 待确认。',
    refresh: '已记录刷新动作；数据渠道与 SoT 待确认。',
    reload: '已记录重新加载动作；数据渠道与 SoT 待确认。',
    retry: '已记录重试动作；数据渠道与 SoT 待确认。',
    'view-usage': '已记录查看动作；权益规则与 SoT 待确认。',
    generate: '已开始生成邀请海报；生成服务与事件名称待确认。',
    'copy-invite-code': '邀请码已复制到本页剪贴反馈；系统埋点与分享渠道待确认。',
    authorize: '已提交授权校核；资格、保护期与绑定事实源待确认。',
    exit: '已选择退出，不继续收集或提交信息。',
    'view-progress': '已打开进度查看；节点事件与事实源待确认。',
  });
  const actionStateTargets = Object.freeze({ refresh: 'loading', reload: 'loading', retry: 'loading', generate: 'generating', authorize: 'checking' });

  global.AMPLIFON_PAGE_SHELL = Object.freeze({ navigation, stateLabels, stateContractFields, actionFeedback });
  if (!global.document) return;

  const pageCss = `
    body { background: #e9e5df; }
    .page-lab { min-height: 100vh; padding: var(--space-5); }
    .page-lab__topbar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); width: min(1180px, 100%); margin: 0 auto var(--space-4); }
    .page-lab__back { display: inline-flex; align-items: center; min-height: var(--control-height); padding: var(--space-2) var(--space-4); border: 1px solid var(--line); border-radius: var(--radius-sm); color: var(--text-main); background: var(--surface); font-size: var(--font-support); font-weight: 700; text-decoration: none; }
    .page-lab__status { color: var(--text-muted); font-size: var(--font-support); text-align: right; }
    .page-workbench { display: grid; grid-template-columns: minmax(390px, 430px) minmax(320px, 1fr); gap: var(--space-5); align-items: start; width: min(1180px, 100%); margin: 0 auto; }
    .page-device-stage { position: relative; justify-self: center; }
    .page-device { position: relative; width: var(--device-width); height: var(--device-height); overflow: auto; overscroll-behavior: contain; border: 8px solid #24211f; border-radius: 42px; background: var(--care-bg); box-shadow: 0 24px 70px rgb(23 23 23 / 24%); scrollbar-width: thin; }
    .page-device::before { content: ''; position: sticky; z-index: 30; top: 8px; left: 50%; display: block; width: 92px; height: 24px; margin: -4px auto -20px; border-radius: 0 0 14px 14px; background: #24211f; }
    .page-device .care-app { width: 100%; min-height: calc(var(--device-height) - 16px); padding-top: var(--space-8); padding-bottom: calc((2 * var(--touch-target)) + var(--space-8)); }
    .page-device-stage > .care-tabs { position: absolute; z-index: 20; left: var(--space-2); bottom: var(--space-2); width: calc(100% - (2 * var(--space-2))); transform: none; border-radius: 0 0 32px 32px; overflow: hidden; }
    .page-device-stage > .care-tabs .care-tab { color: var(--text-muted); text-decoration: none; }
    .page-device-stage > .care-tabs .care-tab__icon { display: block; font-size: var(--font-section); line-height: 1; }
    .page-device-stage > .care-tabs .care-tab__label { display: block; margin-top: var(--space-1); font-size: var(--font-support); }
    .page-device-stage > .care-member-code { position: absolute; right: var(--space-5); bottom: calc(var(--space-2) + var(--touch-target) + var(--space-6) + 1px); min-height: var(--touch-target); padding: var(--space-1); white-space: nowrap; text-decoration: none; }
    .page-sidebar { display: grid; gap: var(--space-4); max-height: var(--device-height); overflow: auto; }
    .page-sidebar__panel { padding: var(--space-5); border: 1px solid var(--line); border-radius: var(--radius-lg); background: rgb(255 255 255 / 96%); box-shadow: var(--shadow-card); }
    .page-sidebar h2 { margin: 0 0 var(--space-3); font-size: var(--font-section); }
    .page-sidebar h3 { margin: var(--space-5) 0 var(--space-2); font-size: var(--font-card); }
    .page-sidebar p { margin: 0; color: var(--text-muted); font-size: var(--font-support); line-height: 1.6; }
    .state-switcher { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .state-switcher button { min-height: var(--control-height); padding: var(--space-2) var(--space-3); border: 1px solid var(--line); border-radius: var(--radius-sm); color: var(--text-main); background: #fff; font-size: var(--font-support); font-weight: 700; cursor: pointer; }
    .state-switcher button[aria-pressed='true'] { border-color: var(--amplifon-red); color: #fff; background: var(--amplifon-red); }
    .criteria-list { display: grid; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
    .criteria-list li { padding: var(--space-3); border-radius: var(--radius-sm); background: #f4f1ed; }
    .criteria-list b { display: block; font-size: var(--font-support); }
    .criteria-list span { display: block; margin-top: var(--space-1); color: var(--text-muted); font-size: var(--font-support); line-height: 1.5; }
    .screen-intro { margin-bottom: var(--space-5); }
    .screen-intro__row { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); }
    .screen-stage { display: grid; gap: var(--space-4); }
    [data-state-view][hidden] { display: none !important; }
    .state-view { display: grid; gap: var(--space-4); }
    .state-copy { margin: 0; color: var(--text-muted); font-size: var(--font-body); line-height: 1.55; }
    .state-actions { display: grid; gap: var(--space-2); margin-top: var(--space-4); }
    .page-action-feedback { margin: 0 0 var(--space-4); padding: var(--space-3) var(--space-4); border-left: 4px solid var(--success); border-radius: var(--radius-sm); color: #155c37; background: var(--success-bg); font-size: var(--font-body); font-weight: 700; line-height: 1.5; }
    .page-action-feedback[hidden] { display: none; }
    .hero-service-card { position: relative; overflow: hidden; padding: var(--space-6); border: 0; color: #fff; background: linear-gradient(145deg, #b70e2a, #e3445f); box-shadow: 0 16px 34px rgb(200 16 46 / 24%); }
    .hero-service-card::after { content: ''; position: absolute; right: -40px; top: -46px; width: 150px; height: 150px; border: 24px solid rgb(255 255 255 / 12%); border-radius: 50%; }
    .hero-service-card .care-meta, .hero-service-card .care-card__body { color: rgb(255 255 255 / 86%); }
    .hero-service-card .care-card__title { margin-top: var(--space-2); font-size: var(--font-title); }
    .hero-service-card .care-button--secondary { color: #8a0b22; border-color: #fff; background: #fff; }
    .status-line { display: flex; align-items: center; gap: var(--space-3); }
    .status-mark { display: grid; place-items: center; width: var(--touch-target); min-width: var(--touch-target); min-height: var(--touch-target); border-radius: 50%; color: var(--success); background: var(--success-bg); font-size: var(--font-title); font-weight: 800; }
    .status-mark--warning { color: var(--warning); background: var(--warning-bg); }
    .status-mark--danger { color: var(--danger); background: var(--danger-bg); }
    .fact-list { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
    .fact-list li { display: flex; justify-content: space-between; gap: var(--space-3); padding-bottom: var(--space-3); border-bottom: 1px solid var(--line); }
    .fact-list li:last-child { padding-bottom: 0; border-bottom: 0; }
    .fact-list span { color: var(--text-muted); font-size: var(--font-support); }
    .fact-list b { max-width: 62%; font-size: var(--font-body); text-align: right; }
    .phase2-preview { position: relative; padding: var(--space-4); border: 1px dashed #ce8b2d; border-radius: var(--radius-md); background: var(--warning-bg); overflow: hidden; }
    .phase2-preview::after { content: 'PHASE 2'; position: absolute; right: -16px; top: 14px; padding: var(--space-1) var(--space-5); color: #fff; background: var(--warning); font-size: var(--font-support); font-weight: 800; transform: rotate(12deg); }
    .phase2-preview h3 { margin: 0; font-size: var(--font-card); }
    .phase2-preview p { margin: var(--space-2) 0 var(--space-3); color: #744500; font-size: var(--font-body); line-height: 1.5; }
    .points-ledger { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); }
    .points-account { padding: var(--space-4); border-radius: var(--radius-md); }
    .points-account:first-child { color: #fff; background: #a70d27; }
    .points-account:last-child { color: #174d3a; background: #dff2e8; }
    .points-account span { display: block; font-size: var(--font-support); line-height: 1.4; }
    .points-account b { display: block; margin-top: var(--space-3); font-size: var(--font-kpi-value); }
    .report-stack { display: grid; gap: var(--space-3); }
    .benefit-status { flex: 0 0 auto; }
    .member-card { padding: var(--space-6); border-radius: var(--radius-lg); color: #fff; background: linear-gradient(145deg, #771023, #c8102e); box-shadow: 0 18px 38px rgb(119 16 35 / 28%); }
    .member-card__top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    .member-card__name { margin: var(--space-5) 0 var(--space-2); font-size: var(--font-title); }
    .member-card__id { font-size: var(--font-body); font-weight: 700; letter-spacing: .08em; }
    .identity-code { display: grid; grid-template-columns: repeat(9, 1fr); gap: var(--space-1); width: 232px; aspect-ratio: 1; margin: var(--space-5) auto; padding: var(--space-3); border: 8px solid #fff; border-radius: var(--radius-sm); background: #fff; box-shadow: var(--shadow-card); }
    .identity-code span { border-radius: 2px; background: #171717; }
    .identity-code span:nth-child(3n), .identity-code span:nth-child(5n) { background: #fff; }
    .identity-note { margin: 0; color: var(--text-muted); font-size: var(--font-body); line-height: 1.55; text-align: center; }
    .profile-card { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-5); color: #fff; background: linear-gradient(145deg, #9f0c26, #cf2945); }
    .profile-card .care-avatar { width: var(--touch-target); min-width: var(--touch-target); min-height: var(--touch-target); color: #8f0b22; background: #fff; }
    .profile-card h2 { margin: 0; font-size: var(--font-title); }
    .profile-card p { margin: var(--space-1) 0 0; color: rgb(255 255 255 / 86%); font-size: var(--font-support); }
    .menu-list { display: grid; gap: var(--space-2); }
    .menu-row { display: flex; align-items: center; min-height: var(--touch-target); padding: var(--space-3) var(--space-4); border: 1px solid var(--line); border-radius: var(--radius-sm); color: var(--text-main); background: var(--surface); text-decoration: none; }
    .menu-row__icon { display: grid; place-items: center; width: 42px; min-width: 42px; height: 42px; margin-right: var(--space-3); border-radius: 50%; color: var(--amplifon-red); background: #fdebed; font-weight: 800; }
    .menu-row b { font-size: var(--font-body); }
    .menu-row span:last-child { margin-left: auto; color: var(--text-muted); font-size: var(--font-support); }
    .skeleton { min-height: 22px; border-radius: 999px; background: linear-gradient(90deg, #ece8e3, #f9f7f4, #ece8e3); background-size: 200% 100%; }
    .skeleton + .skeleton { margin-top: var(--space-3); }
    .skeleton--short { width: 58%; }
    .scope-note { padding: var(--space-3); border-left: 4px solid var(--info); color: #164f81; background: var(--info-bg); font-size: var(--font-body); line-height: 1.5; }
    .state-contract { display: grid; gap: var(--space-3); margin: 0; }
    .state-contract__row { padding: var(--space-3); border-radius: var(--radius-sm); background: #f4f1ed; }
    .state-contract dt { color: var(--text-main); font-size: var(--font-support); font-weight: 800; }
    .state-contract dd { margin: var(--space-1) 0 0; color: var(--text-muted); font-size: var(--font-support); line-height: 1.55; }
    @media (max-width: 820px) {
      .page-lab { padding: 0; }
      .page-lab__topbar { min-height: 72px; padding: var(--space-3); padding-right: calc(64px + var(--space-6)); margin: 0; background: #fff; }
      .page-lab__status { display: none; }
      .page-workbench { display: block; min-width: 0; max-width: 100%; overflow-x: hidden; }
      .page-device-stage { width: 100%; min-width: 0; max-width: 100%; overflow-x: clip; }
      .page-device { width: 100%; max-width: 100%; height: auto; min-height: calc(100vh - 72px); overflow-x: hidden; border: 0; border-radius: 0; box-shadow: none; }
      .page-device::before { display: none; }
      .page-device .care-app { width: 100%; min-width: 0; max-width: 100%; min-height: calc(100vh - 72px); overflow-x: hidden; }
      .screen-intro__row { flex-wrap: wrap; min-width: 0; max-width: 100%; }
      .screen-intro__row > *, .screen-stage, .state-view, .state-view > *, .status-line > *, .state-actions > * { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
      .state-view { min-width: 0; max-width: 100%; }
      .page-sidebar { max-height: none; padding: var(--space-4); }
      .page-device-stage > .care-tabs { position: fixed; left: 0; bottom: 0; width: 100%; border-radius: 0; }
      .page-device-stage > .care-tabs .care-tab { min-width: 0; overflow-wrap: anywhere; }
      .page-device-stage > .care-member-code { position: fixed; top: var(--space-2); right: var(--space-4); bottom: auto; }
    }
    @media (max-width: 480px) {
      .points-ledger { grid-template-columns: 1fr; }
      .status-line, .fact-list li { align-items: flex-start; flex-wrap: wrap; }
      .fact-list b { max-width: 100%; text-align: left; }
      .hero-service-card { padding: var(--space-5); }
    }
  `;

  function createElement(tag, className, text) {
    const element = global.document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function buildTabs(activeTab) {
    const nav = createElement('nav', 'care-tabs');
    nav.setAttribute('aria-label', '小程序主导航');
    for (const tab of navigation.tabs) {
      const link = createElement('a', 'care-tab');
      link.href = tab.href;
      link.dataset.tabId = tab.id;
      if (tab.id === activeTab) link.setAttribute('aria-current', 'page');
      const icon = createElement('span', 'care-tab__icon', tab.icon);
      icon.setAttribute('aria-hidden', 'true');
      link.append(icon, createElement('span', 'care-tab__label', tab.label));
      nav.append(link);
    }
    return nav;
  }

  function buildMemberCodeLink() {
    const link = createElement('a', 'care-member-code', navigation.memberCode.label);
    link.href = navigation.memberCode.href;
    link.dataset.memberCodeEntry = '';
    link.setAttribute('aria-label', '打开会员码身份展示');
    return link;
  }

  function writeNavigationGeometry(stage, tabs, memberCodeLink) {
    if (!memberCodeLink) {
      stage.setAttribute('data-navigation-geometry', 'member-code-self-omitted');
      stage.removeAttribute('data-member-code-tab-gap');
      return;
    }
    const measure = () => {
      const tabRect = tabs.getBoundingClientRect();
      const memberRect = memberCodeLink.getBoundingClientRect();
      const gap = Math.round(tabRect.top - memberRect.bottom);
      stage.setAttribute('data-member-code-tab-gap', String(gap));
      stage.setAttribute('data-navigation-geometry', gap >= 24 ? 'member-code-clear' : 'member-code-overlap');
    };
    measure();
    if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(measure);
  }

  function initPage() {
    const root = global.document.querySelector('main[data-screen-id][data-shell-navigation="care-four-tabs"]');
    if (!root) return;
    const data = global.AMPLIFON_TRACEABILITY;
    const screen = data?.screens?.find((item) => item.screenId === root.dataset.screenId);
    const title = screen?.title ?? root.dataset.screenId;
    global.document.title = `${title} · Amplifon Care UI`;

    const style = createElement('style');
    style.dataset.pageShellStyles = '';
    style.textContent = pageCss;
    global.document.head.append(style);

    const lab = createElement('div', 'page-lab');
    const topbar = createElement('header', 'page-lab__topbar');
    const back = createElement('a', 'page-lab__back', '← 返回设计追溯画布');
    back.href = '../index.html';
    topbar.append(back, createElement('span', 'page-lab__status', `${root.dataset.screenId} · 独立 file:// 页面`));
    const workbench = createElement('div', 'page-workbench');
    const stage = createElement('div', 'page-device-stage');
    const device = createElement('div', 'page-device');
    device.setAttribute('aria-label', `${title}设备预览`);

    root.parentNode.insertBefore(lab, root);
    device.append(root);
    const tabs = buildTabs(root.dataset.activeTab);
    const omitMemberCodeSelfLink = root.dataset.screenId === navigation.memberCode.selfScreenId;
    const memberCodeLink = omitMemberCodeSelfLink ? null : buildMemberCodeLink();
    stage.append(device, tabs);
    if (memberCodeLink) stage.append(memberCodeLink);

    const feedback = createElement('p', 'page-action-feedback');
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    feedback.hidden = true;
    root.insertBefore(feedback, root.querySelector('.screen-stage'));

    const sidebar = createElement('aside', 'page-sidebar');
    sidebar.setAttribute('aria-label', '状态与验收依据');
    const statePanel = createElement('section', 'page-sidebar__panel');
    statePanel.append(createElement('h2', '', '状态覆盖'));
    const switcher = createElement('div', 'state-switcher');
    switcher.setAttribute('role', 'group');
    switcher.setAttribute('aria-label', '切换页面状态');
    const views = [...root.querySelectorAll('[data-state-view]')];
    const buttons = [];

    const contractPanel = createElement('section', 'page-sidebar__panel');
    contractPanel.setAttribute('data-state-contract-panel', '');
    const contractHeading = createElement('h2', '', '当前状态证据');
    const contractId = createElement('p', '', '');
    const contractList = createElement('dl', 'state-contract');
    const contractValues = {};
    for (const field of stateContractFields) {
      const row = createElement('div', 'state-contract__row');
      const term = createElement('dt', '', stateContractLabels[field]);
      const value = createElement('dd', '', '');
      value.setAttribute('data-state-contract-field', field);
      contractValues[field] = value;
      row.append(term, value);
      contractList.append(row);
    }
    contractPanel.append(contractHeading, contractId, contractList);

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
      const stateId = view.dataset.stateView;
      const canonicalState = screen?.states?.find((item) => item.stateId === stateId);
      const button = createElement('button', '', canonicalState?.label ?? stateLabels[stateId] ?? stateId);
      button.type = 'button';
      button.dataset.stateTarget = stateId;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => selectState(stateId));
      buttons.push(button);
      switcher.append(button);
    }
    statePanel.append(switcher);

    root.addEventListener('click', (event) => {
      const control = event.target.closest('[data-action]');
      if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
      const action = control.dataset.action;
      feedback.textContent = control.dataset.feedback || actionFeedback[action] || '已记录动作；渠道与 SoT 待确认。';
      feedback.hidden = false;
      const nextState = control.dataset.nextState || actionStateTargets[action];
      if (nextState && views.some((view) => view.dataset.stateView === nextState)) selectState(nextState);
    });

    const criteriaPanel = createElement('section', 'page-sidebar__panel');
    criteriaPanel.append(createElement('h2', '', 'Criteria 侧栏'));
    const criteriaList = createElement('ul', 'criteria-list');
    for (const criterionId of screen?.criteria ?? []) {
      const criterion = data?.criteria?.find((item) => item.criterionId === criterionId);
      const item = createElement('li');
      item.append(createElement('b', '', criterionId), createElement('span', '', criterion?.acceptance ?? '待确认：验收口径'));
      criteriaList.append(item);
    }
    criteriaPanel.append(criteriaList);
    sidebar.append(statePanel, contractPanel, criteriaPanel);
    workbench.append(stage, sidebar);
    lab.append(topbar, workbench);
    writeNavigationGeometry(stage, tabs, memberCodeLink);

    const parameters = new URL(global.location.href).searchParams;
    const requested = parameters.get('state');
    const initial = views.some((view) => view.dataset.stateView === requested) ? requested : 'default';
    selectState(initial);
    if (parameters.get('selftest') === '1') {
      const activeView = views.find((view) => view.dataset.stateView === initial);
      const requestedAction = parameters.get('action');
      const requestedSelector = requestedAction ? `[data-action="${requestedAction}"]` : '[data-action="refresh"], [data-action="reload"], [data-action="retry"]';
      const selftestControl = activeView?.querySelector(requestedSelector);
      const expectedState = selftestControl ? (selftestControl.dataset.nextState || actionStateTargets[selftestControl.dataset.action] || initial) : '';
      if (selftestControl) selftestControl.click();
      root.setAttribute('data-selftest-action', selftestControl?.dataset.action ?? 'missing');
      root.setAttribute('data-selftest-feedback', feedback.hidden ? 'missing' : 'visible');
      root.setAttribute('data-selftest-state-transition', expectedState && root.dataset.currentState === expectedState ? 'pass' : 'fail');
    }
  }

  if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', initPage, { once: true });
  else initPage();
}(typeof window !== 'undefined' ? window : globalThis));
