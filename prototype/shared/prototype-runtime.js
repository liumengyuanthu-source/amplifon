/* ============================================================
   Amplifon 原型 · 运行时（重建版）
   原 ../shared/*.js 缺失，本文件恢复全部交互：
   Tabbar 导航 / 返回 / data-action 演示动作 / 测听答题
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 页面路由表（按 Tab 文案映射） ---------- */
  var ROUTES = {
    '首页': 'home.html',
    '服务': 'service.html',
    '会员码': 'code.html',
    '权益': 'benefits.html',
    '我的': 'me.html'
  };

  var here = location.pathname.split('/').pop() || 'home.html';

  /* Prototype-only identity fixtures write through the shared demo store. */
  if (window.AmplifonFigmaState && typeof window.AmplifonFigmaState.initializeIdentity === 'function') {
    window.AmplifonFigmaState.initializeIdentity();
  }

  /* ---------- 标记含 tabbar 的页面（用于底部留白） ---------- */
  if (document.querySelector('.tabbar')) {
    document.body.classList.add('has-tabbar');
  }

  /* ---------- 当前 Tab 高亮校正 ---------- */
  document.querySelectorAll('.tabbar .tab, .tabbar .tabcode').forEach(function (el) {
    var label = (el.querySelector('span') || {}).textContent || '';
    label = label.trim();
    if (ROUTES[label] === here) el.classList.add('on');
  });

  /* ---------- 全局点击代理 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;

    /* 1) Tabbar 导航 */
    var tab = t.closest && t.closest('.tabbar .tab, .tabbar .tabcode');
    if (tab) {
      var label = ((tab.querySelector('span') || {}).textContent || '').trim();
      var target = ROUTES[label];
      if (target && target !== here) {
        e.preventDefault();
        location.href = target;
      }
      return;
    }

    /* 2) 返回按钮：‹ 开头的链接优先 history.back，无历史退回首页 */
    var backLink = t.closest && t.closest('a[href$=".html"]');
    if (backLink && backLink.textContent.trim().charAt(0) === '‹') {
      e.preventDefault();
      if (history.length > 1 && document.referrer) history.back();
      else location.href = backLink.getAttribute('href');
      return;
    }

    /* 3) 演示动作：拨号 / 导航 / 分享 / 选择 */
    var act = t.closest && t.closest('[data-action],[data-store-action]');
    if (act) {
      var type = act.getAttribute('data-action') || act.getAttribute('data-store-action');
      if (type === 'phone') { toast('演示环境：显示门店联系信息'); }
      else if (type === 'navigation') { toast('演示环境：显示门店位置占位'); }
      else if (type === 'share') { toast('演示环境：将调起分享面板'); }
      else if (type === 'select') {
        act.parentElement && act.parentElement.querySelectorAll('[data-action],[data-store-action]').forEach(function (s) { s.classList.remove('on'); });
        act.classList.add('on');
      }
      return;
    }

    /* 4) 测听答题 */
    var ans = t.closest && t.closest('[data-hearing-answer]');
    if (ans) {
      ans.parentElement.querySelectorAll('[data-hearing-answer]').forEach(function (s) { s.classList.remove('on'); });
      ans.classList.add('on');
      return;
    }

    /* 5) data-nav 显式跳转 */
    var nav = t.closest && t.closest('[data-nav]');
    if (nav) {
      var to = nav.getAttribute('data-nav');
      if (to) { e.preventDefault(); location.href = to; }
      return;
    }

    /* 6) prototype-only identity verification */
    var verify = t.closest && t.closest('[data-verify-member],[data-guest-verify]');
    if (verify && window.AmplifonFigmaState) {
      e.preventDefault();
      window.AmplifonFigmaState.verifyMember();
      toast('会员身份验证完成（演示）');
    }
  }, { passive: false });

  /* ---------- 轻量 Toast ---------- */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.style.cssText =
        'position:fixed;left:50%;bottom:120px;transform:translateX(-50%) translateY(8px);' +
        'background:rgba(37,22,26,.92);color:#fff;font-size:14px;font-weight:600;' +
        'padding:11px 18px;border-radius:999px;z-index:9999;opacity:0;' +
        'transition:opacity .18s ease,transform .18s ease;pointer-events:none;' +
        'max-width:80vw;text-align:center;font-family:inherit;';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(function () {
      toastEl.style.opacity = '1';
      toastEl.style.transform = 'translateX(-50%) translateY(0)';
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translateX(-50%) translateY(8px)';
    }, 1600);
  }
  window.AmplifonToast = toast;

  /* ---------- 页面进入淡入，缓解跳转生硬感 ---------- */
  document.documentElement.style.opacity = '0';
  document.documentElement.style.transition = 'opacity .15s ease';
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.documentElement.style.opacity = '1';
    });
  });
})();
