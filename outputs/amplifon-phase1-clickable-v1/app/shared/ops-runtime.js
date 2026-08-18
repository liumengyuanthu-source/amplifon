(function (global) {
  'use strict';

  const hierarchy = Object.freeze(['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE']);
  const actions = Object.freeze(['drill-down', 'breadcrumb-up', 'generate-report', 'export-report', 'open-exceptions', 'review-binding', 'resolve-exception']);
  const config = Object.freeze({
    hierarchy,
    views: Object.freeze({ HQ: { canDrill: true }, STORE: { canDrill: false } }),
    actions,
    reportMode: 'on-demand'
  });
  global.AmplifonOpsConfig = config;
  if (!global.document?.addEventListener) return;

  const nodes = {
    GLOBAL: [{ id:'EAST', name:'示例：华东大区' }, { id:'NORTH', name:'示例：华北大区' }, { id:'SOUTH', name:'示例：华南大区' }],
    REGION: [{ id:'SH-AREA', name:'示例：上海区域' }, { id:'JS-AREA', name:'示例：江苏区域' }],
    AREA: [{ id:'SH', name:'示例：上海市' }, { id:'SZ', name:'示例：苏州市' }],
    CITY: [{ id:'XUHUI', name:'示例：徐汇门店' }, { id:'JINGAN', name:'示例：静安门店' }],
    STORE: []
  };
  let context = { view:'HQ', index:0, path:[{ level:'GLOBAL', name:'全国' }] };

  function interactive(element, label, handler) {
    if (!element) return;
    element.dataset.opsAction = label;
    element.tabIndex = 0;
    element.setAttribute('role', 'button');
    element.addEventListener('click', handler);
    element.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handler(); } });
  }

  function showModal(title, body, primaryLabel = '完成', onPrimary) {
    const modal = global.document.createElement('div');
    modal.className = 'ops-modal';
    modal.innerHTML = `<section class="ops-modal__card" role="dialog" aria-modal="true"><h2>${title}</h2><p>${body}</p><div class="ops-modal__meta">示例数据 · 系统 Owner、字段、接口、统计口径与审计规则待确认</div><div class="ops-modal__actions"><button type="button" data-close>关闭</button><button type="button" class="primary" data-primary>${primaryLabel}</button></div></section>`;
    global.document.body.appendChild(modal);
    modal.querySelector('[data-close]').onclick = () => modal.remove();
    modal.querySelector('[data-primary]').onclick = () => { if (onPrimary) onPrimary(); modal.remove(); };
    modal.querySelector('[data-primary]').focus();
  }

  function currentLevel() { return hierarchy[context.index]; }
  function renderScope() {
    const scope = global.document.querySelector('[data-ops-scope]');
    if (!scope) return;
    const storeLocked = context.view === 'STORE';
    const nextLevel = hierarchy[context.index + 1];
    const children = storeLocked ? [] : nodes[currentLevel()] || [];
    scope.innerHTML = `<div><div class="ops-scope__title">查看范围 <span class="ops-scope__badge">${context.view === 'HQ' ? '总部视角' : '门店视角'}</span><span class="ops-evidence">组织实例与权限为示例</span></div><div class="ops-scope__crumb" data-scope-breadcrumb>${context.path.map((part) => `${part.level} · ${part.name}`).join('  /  ')}</div></div><div class="ops-scope__children" data-scope-children></div>`;
    const container = scope.querySelector('[data-scope-children]');
    if (context.index > 0 && !storeLocked) {
      const up = global.document.createElement('button'); up.textContent = '← 返回上级'; up.dataset.opsAction = 'breadcrumb-up'; up.onclick = () => { context.index -= 1; context.path.pop(); renderScope(); updateMetricContext(); }; container.appendChild(up);
    }
    if (storeLocked) {
      const locked = global.document.createElement('button'); locked.textContent = '范围已锁定：示例门店'; locked.disabled = true; container.appendChild(locked);
      return;
    }
    if (currentLevel() === 'STORE') {
      const leaf = global.document.createElement('button'); leaf.textContent = '已到门店层级 · 不可继续下钻'; leaf.disabled = true; container.appendChild(leaf);
      return;
    }
    children.forEach((child) => {
      const button = global.document.createElement('button');
      button.className = 'primary';
      button.textContent = `${nextLevel} · ${child.name}`;
      button.dataset.opsAction = 'drill-down';
      button.dataset.targetLevel = nextLevel;
      button.onclick = () => { context.index += 1; context.path.push({ level:nextLevel, name:child.name }); renderScope(); updateMetricContext(); };
      container.appendChild(button);
    });
  }

  function updateMetricContext() {
    global.document.querySelectorAll('.top .sub').forEach((element) => {
      const prefix = context.view === 'HQ' ? '总部视角' : '门店视角';
      element.textContent = `${prefix} · ${currentLevel()} · ${context.path.at(-1).name} · 示例数据 / 口径待确认`;
    });
  }

  function injectScope() {
    const activeView = global.document.querySelector('.view.on');
    if (!activeView || activeView.querySelector('[data-ops-scope]')) return;
    const scope = global.document.createElement('section');
    scope.className = 'ops-scope';
    scope.dataset.opsScope = 'true';
    activeView.querySelector('.top')?.insertAdjacentElement('afterend', scope);
    renderScope();
    updateMetricContext();
  }

  function setOpsView(view) {
    context = view === 'STORE'
      ? { view:'STORE', index:4, path:[{ level:'STORE', name:'示例：徐汇门店' }] }
      : { view:'HQ', index:0, path:[{ level:'GLOBAL', name:'全国' }] };
    global.setView?.(view === 'STORE' ? 'store' : 'hq');
    global.document.querySelectorAll('[data-ops-scope]').forEach((node) => node.remove());
    injectScope();
  }

  function wireDashboard() {
    global.document.querySelectorAll('.seg div').forEach((element) => interactive(element, element.textContent.includes('门店') ? 'select-store' : 'select-hq', () => setOpsView(element.textContent.includes('门店') ? 'STORE' : 'HQ')));
    [...global.document.querySelectorAll('.btn,.dl')].forEach((element) => {
      if (/导出|下载/.test(element.textContent)) interactive(element, 'export-report', async () => {
        const response = await global.AmplifonMockApi.request('exportMonthlyReport', {}, { delay:120 });
        showModal('月度报告导出就绪（示例）', `请求 ${response.requestId} 已完成。演示环境不生成真实 Excel 文件。`, '知道了');
      });
    });
    global.document.querySelectorAll('.rep .ph').forEach((header) => interactive(header, 'generate-report', async () => {
      await global.AmplifonMockApi.request('generateMonthlyReport', {}, { delay:120 });
      showModal('按需生成月度报告', '报告已按当前视角与组织范围生成（示例）。');
    }));
    const navItems = [...global.document.querySelectorAll('.ni')];
    const navRoutes = [
      ['数据看板', 'dashboard.html'],
      ['邀请与绑定', 'store-workbench.html'],
      ['埋点监测', 'analytics.html'],
      ['积分与奖励', 'rewards.html'],
      ['会员与等级', 'members.html'],
      ['复聪大使', 'ambassadors.html'],
      ['报告中心', 'reports.html'],
      ['规则配置', 'rules.html'],
    ];
    for (const [label, route] of navRoutes) {
      const item = navItems.find((element) => element.textContent.includes(label));
      interactive(item, `open-${route.replace('.html','')}`, () => { global.location.href = route; });
    }
  }

  function renderStoreWorkbench() {
    const main = global.document.querySelector('.main');
    if (!main) return;
    main.innerHTML = `<div class="ops-workbench-header"><span class="back" data-back>← 返回看板</span><h1>邀请与绑定工作台</h1><span class="ops-evidence">门店范围锁定 · 示例数据</span></div><div class="kpis"><div class="kpi"><div class="kl">待审核绑定</div><div class="kn">6</div><div class="kd wn">接口与口径待确认</div></div><div class="kpi"><div class="kl">已到店未绑定</div><div class="kn">2</div><div class="kd dn">建议今日处理</div></div><div class="kpi"><div class="kl">本周已完成</div><div class="kn">18</div><div class="kd up">示例值</div></div></div><section class="ops-scope" data-ops-scope></section><div class="grid"><section class="panel" style="flex:1"><div class="ph"><h3>绑定审核队列</h3><div class="more">仅本店授权范围</div></div><table class="ops-table"><thead><tr><th>申请</th><th>介绍人</th><th>被介绍人</th><th>状态</th><th>证据</th><th>操作</th></tr></thead><tbody><tr><td>B-001（示例）</td><td>王女士</td><td>李先生</td><td><span class="ops-state">待审核</span></td><td>来源待确认</td><td class="act" data-review>审核</td></tr><tr><td>B-002（示例）</td><td>周女士</td><td>陈先生</td><td><span class="ops-state bad">疑似重复</span></td><td>规则待确认</td><td class="act" data-review>人工核对</td></tr></tbody></table></section></div>`;
    context = { view:'STORE', index:4, path:[{ level:'STORE', name:'示例：徐汇门店' }] };
    renderScope();
    interactive(main.querySelector('[data-back]'), 'back-dashboard', () => { global.location.href = 'dashboard.html#store'; });
    main.querySelectorAll('[data-review]').forEach((element) => interactive(element, 'review-binding', async () => { await global.AmplifonMockApi.request('submitBindingReview', {}, { delay:120 }); showModal('审核已提交（示例）', '生产环境需要后端权限校验、审计事件及防重复提交。'); }));
  }

  function renderExceptions() {
    const main = global.document.querySelector('.main');
    if (!main) return;
    main.innerHTML = `<div class="ops-workbench-header"><span class="back" data-back>← 返回看板</span><h1>异常与对账中心</h1><span class="ops-evidence">总部授权范围 · 示例数据</span></div><div class="kpis"><div class="kpi"><div class="kl">已到店未绑定</div><div class="kn">17</div><div class="kd dn">待人工补绑</div></div><div class="kpi"><div class="kl">保护期预警</div><div class="kn">23</div><div class="kd wn">7 天内到期</div></div><div class="kpi"><div class="kl">积分对账差异</div><div class="kn">1</div><div class="kd dn">待复核</div></div><div class="kpi"><div class="kl">迁移未激活</div><div class="kn">5</div><div class="kd wn">待门店认领</div></div></div><section class="ops-scope" data-ops-scope></section><div class="grid"><section class="panel" style="flex:1"><div class="ph"><h3>异常队列</h3><div class="more">操作将记录审计事件（接口待确认）</div></div><table class="ops-table"><thead><tr><th>异常编号</th><th>类型</th><th>组织范围</th><th>状态</th><th>建议动作</th><th>操作</th></tr></thead><tbody><tr><td>E-001（示例）</td><td>已到店未绑定</td><td>示例：上海区域</td><td><span class="ops-state bad">待处理</span></td><td>核验证据后补绑</td><td class="act" data-resolve>开始处理</td></tr><tr><td>E-002（示例）</td><td>积分对账差异</td><td>示例：徐汇门店</td><td><span class="ops-state">待复核</span></td><td>对比 CRM/SCRM</td><td class="act" data-resolve>人工核对</td></tr></tbody></table></section></div>`;
    context = { view:'HQ', index:0, path:[{ level:'GLOBAL', name:'全国' }] };
    renderScope();
    interactive(main.querySelector('[data-back]'), 'back-dashboard', () => { global.location.href = 'dashboard.html'; });
    main.querySelectorAll('[data-resolve]').forEach((element) => interactive(element, 'resolve-exception', async () => { await global.AmplifonMockApi.request('actOnException', {}, { delay:120 }); showModal('异常动作已记录（示例）', '真实环境需校验处理权限、幂等键、证据附件与审计字段。'); }));
  }

  global.document.addEventListener('DOMContentLoaded', () => {
    const id = global.document.body.dataset.screenId;
    if (id === 'PC-STORE-01') return renderStoreWorkbench();
    if (id === 'PC-EXCEPTION-01') return renderExceptions();
    wireDashboard();
    setOpsView(id === 'PC-DASHBOARD-STORE' || global.location.hash === '#store' ? 'STORE' : 'HQ');
  });
})(window);
