(function attachOpsModules(global) {
  'use strict';
  const ITEMS = Object.freeze([
    { key: 'dashboard', label: '经营 Dashboard', group: 'business', href: 'dashboard.html', storeHref: 'dashboard_store.html' },
    { key: 'analytics', label: '小程序监测 · We分析', group: 'wechat', href: 'analytics.html', hqOnly: true },
    { key: 'bindings', label: '推荐与绑定', group: 'scrm', href: 'store-workbench.html' },
    { key: 'rewards', label: '积分与奖励', group: 'scrm', href: 'rewards.html' },
    { key: 'members', label: '会员与等级', group: 'scrm', href: 'members.html' },
    { key: 'reports', label: '报告中心', group: 'reports', href: 'reports.html' },
    { key: 'rules', label: '规则配置', group: 'it', href: 'rules.html', hqOnly: true },
    { key: 'exceptions', label: '异常与人工核对', group: 'it', href: 'exceptions.html', hqOnly: true },
  ]);
  const GROUPS = Object.freeze({ business: '经营总览', wechat: '微信原生能力', scrm: '群脉 SCRM 运营', reports: '按需报告', it: 'IT 管理 · 仅授权角色' });
  function scope() {
    return new URLSearchParams(global.location.search).get('scope') === 'store' || global.document?.body?.dataset?.pcScope === 'store' ? 'store' : 'hq';
  }
  function routeFor(item, currentScope) {
    if (currentScope === 'store') return item.key === 'dashboard' ? item.storeHref : `${item.href}?scope=store`;
    return item.href;
  }
  function visibleItems(currentScope) { return ITEMS.filter((item) => !(currentScope === 'store' && item.hqOnly)); }
  function nav(active) {
    const currentScope = scope();
    const role = currentScope === 'store' ? '门店运营视角' : '总部运营视角';
    let lastGroup = '';
    return `<div class="ops-brand">amplifon<small>安湃声运营平台</small></div><div class="ops-role"><b>${role}</b><span>${currentScope === 'store' ? '授权范围：徐汇门店（锁定）' : '授权范围：总部 → 大区 → 城市 → 门店'}</span></div><nav class="ops-nav-links" aria-label="运营后台">${visibleItems(currentScope).map((item) => {
      const groupLabel = item.group !== lastGroup ? `<small class="ops-nav-group" data-nav-group-label="${item.group}">${GROUPS[item.group]}</small>` : '';
      lastGroup = item.group;
      return `${groupLabel}<a class="${item.key === active ? 'on' : ''}" data-pc-nav data-nav-key="${item.key}" data-nav-group="${item.group}" ${item.key === active ? 'aria-current="page" ' : ''}href="${routeFor(item, currentScope)}"><span>${item.label}</span></a>`;
    }).join('')}</nav>`;
  }
  function show(title, body) {
    const modal = document.createElement('div');
    modal.className = 'ops-modal';
    modal.innerHTML = `<article role="dialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2><p>${body}</p><p class="ops-boundary">本地原型反馈；真实接口、权限、审计、幂等与字段口径待 IT / 群脉确认。</p><button type="button">关闭</button></article>`;
    document.body.appendChild(modal);
    modal.querySelector('button').focus();
    modal.querySelector('button').onclick = () => modal.remove();
  }
  function attachMetricControls() {
    document.querySelectorAll('[data-we-metric]').forEach((button) => button.addEventListener('click', () => {
      document.querySelectorAll('[data-we-metric]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      const chart = document.querySelector('[data-we-chart]');
      if (chart) chart.dataset.activeMetric = button.dataset.weMetric;
      const label = document.querySelector('[data-we-chart-label]');
      if (label) label.textContent = `${button.textContent.trim()}趋势（演示布局）`;
    }));
  }
  function attachTabs() {
    document.querySelectorAll('[data-reward-tab]').forEach((tab) => tab.addEventListener('click', () => {
      const key = tab.dataset.rewardTab;
      document.querySelectorAll('[data-reward-tab]').forEach((item) => item.setAttribute('aria-selected', String(item === tab)));
      document.querySelectorAll('[data-reward-panel]').forEach((panel) => { panel.hidden = panel.dataset.rewardPanel !== key; });
    }));
    document.querySelectorAll('[data-member-tab]').forEach((tab) => tab.addEventListener('click', () => {
      const key = tab.dataset.memberTab;
      document.querySelectorAll('[data-member-tab]').forEach((item) => item.setAttribute('aria-selected', String(item === tab)));
      document.querySelectorAll('[data-member-panel]').forEach((panel) => { panel.hidden = panel.dataset.memberPanel !== key; });
    }));
  }
  function attachReports() {
    const selectAll = document.querySelector('[data-report-select-all]');
    if (selectAll) selectAll.addEventListener('change', () => document.querySelectorAll('[data-report-metric]').forEach((item) => { item.checked = selectAll.checked; }));
    const feedback = document.querySelector('[data-report-feedback]');
    const setFeedback = (status, message) => { if (feedback) { feedback.dataset.reportFeedback = status; feedback.textContent = message; feedback.hidden = false; } };
    document.querySelector('[data-download-template]')?.addEventListener('click', () => setFeedback('template', 'Excel 字段模板已准备（本地演示，不含生产数据）。'));
    document.querySelector('[data-generate-report]')?.addEventListener('click', () => {
      const count = document.querySelectorAll('[data-report-metric]:checked').length;
      setFeedback('generated', `已按当前筛选生成 ${count} 项指标的 Excel 演示任务；真实文件待接口联调。`);
    });
  }
  function attach() {
    const navRoot = document.querySelector('[data-ops-module-nav]');
    if (navRoot) navRoot.innerHTML = nav(document.body.dataset.module);
    document.querySelectorAll('[data-demo-action]').forEach((button) => button.addEventListener('click', () => show(button.dataset.actionTitle || button.textContent.trim(), button.dataset.actionBody || '操作已记录（演示）。')));
    attachMetricControls(); attachTabs(); attachReports();
  }
  global.AmplifonOpsModules = Object.freeze({ items: ITEMS, groups: GROUPS, routeFor, show });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach, { once: true }); else attach();
})(window);
