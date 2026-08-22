(function attachAmplifonShell(global) {
  const document = global.document;
  const FALLBACK_TARGET = 'home.html';
  const HOME_FALLBACK_TARGET = '../index.html';
  const SUPPORT_MESSAGE = '演示环境：正式号码及服务时间由业务与 IT 确认';
  const PRIMARY_TABS = [
    { file: 'home.html', label: '首页', icon: 'home' },
    { file: 'service.html', label: '服务', icon: 'service' },
    { file: 'code.html', label: '会员码', icon: 'code', code: true },
    { file: 'benefits.html', label: '权益', icon: 'benefits' },
    { file: 'me.html', label: '我的', icon: 'me' },
  ];
  const TAB_ICON_PATHS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/>',
    service: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    code: '<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
    benefits: '<path d="M20 13.2 13.2 20a2 2 0 0 1-2.8 0l-6.5-6.5a2 2 0 0 1 0-2.8V4h6.7a2 2 0 0 1 1.4.6l8 8a.9.9 0 0 1 0 1.2Z"/><circle cx="8" cy="8" r="1.4"/>',
    me: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  };
  const CONTROL_SELECTOR = 'a,button,input,select,textarea,[role="button"],[contenteditable]';
  const DRAG_THRESHOLD = 8;
  const dragState = { active: false, startY: 0, startScrollTop: 0, moved: false };
  let activeScroll = null;
  let activePointerId = null;
  let suppressNextClick = false;
  let suppressClickPoint = null;
  let suppressClickTimer = 0;
  let supportInvoker = null;

  function currentManifestEntry() {
    const file = global.location.pathname.split('/').pop();
    return global.AMPLIFON_PAGE_MANIFEST?.find?.((entry) => entry.file === file) || null;
  }

  function currentTabTarget(file) {
    return PRIMARY_TABS.some((tab) => tab.file === file) ? file : null;
  }

  function markReady(shell) {
    shell.dataset.shellReady = 'true';
    document.documentElement.dataset.shellReady = 'true';
    document.body?.classList.remove('has-tabbar');
  }

  function isMobileManifestPage() {
    return currentManifestEntry()?.kind === 'mobile';
  }

  function sameOriginReferrer() {
    if (!document.referrer) return false;
    try {
      return new URL(document.referrer).origin === global.location.origin;
    } catch {
      return false;
    }
  }

  function targetExists(target) {
    if (!target || /^[a-z]+:/i.test(target) || target.startsWith('//')) return false;
    return true;
  }

  function fallbackTarget() {
    return document.body?.dataset?.screenId === 'MP-HOME-01' ? HOME_FALLBACK_TARGET : FALLBACK_TARGET;
  }

  function goBack() {
    if (sameOriginReferrer() && global.history.length > 1) {
      global.history.back();
      return;
    }

    const target = document.body?.dataset?.backTarget;
    global.location.href = targetExists(target) ? target : fallbackTarget();
  }

  function backButton() {
    const button = document.createElement('button');
    button.className = 'app-back';
    button.type = 'button';
    button.setAttribute('data-back-control', '');
    button.setAttribute('aria-label', '返回上一页');
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>';
    button.addEventListener('click', goBack);
    return button;
  }

  function toast(message) {
    if (typeof global.AmplifonToast === 'function') {
      global.AmplifonToast(message);
      return;
    }

    let toastEl = document.querySelector('[data-shell-toast]');
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'support-toast';
      toastEl.setAttribute('data-shell-toast', '');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('on');
    clearTimeout(toastEl._supportTimer);
    toastEl._supportTimer = setTimeout(() => toastEl.classList.remove('on'), 1800);
  }

  function supportDialog() {
    let dialog = document.querySelector('[data-support-dialog]');
    if (dialog) return dialog;

    dialog = document.createElement('div');
    dialog.className = 'support-dialog';
    dialog.hidden = true;
    dialog.setAttribute('data-support-dialog', '');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'support-dialog-title');
    dialog.innerHTML = `
      <div class="support-dialog__panel">
        <button type="button" class="support-dialog__close" data-support-close aria-label="关闭客服弹层">×</button>
        <div class="support-dialog__eyebrow">演示客服</div>
        <h2 id="support-dialog-title">需要人工协助？</h2>
        <p data-support-context>正式 400 号码与服务时间需业务与 IT 确认。</p>
        <div class="support-dialog__actions">
          <button type="button" class="support-dialog__action primary" data-support-action="phone">演示拨打 400</button>
          <a class="support-dialog__action" href="stores.html" data-support-action="stores">查找门店</a>
        </div>
      </div>`;
    document.body.appendChild(dialog);

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog || event.target.closest('[data-support-close]')) closeSupport();
      const action = event.target.closest('[data-support-action="phone"]');
      if (action) {
        event.preventDefault();
        toast(SUPPORT_MESSAGE);
      }
    });

    return dialog;
  }

  function supportButton(container) {
    let button = document.querySelector('[data-support-button]');
    if (button) {
      if (container && button.parentElement !== container) container.prepend(button);
      return button;
    }

    button = document.createElement('button');
    button.type = 'button';
    button.className = 'support-fab';
    button.setAttribute('data-support-button', '');
    button.setAttribute('aria-label', '打开 400 客服演示');
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7.2 3.8 4.9 5.1c-.7.4-1 1.2-.8 2 1.3 6.1 6 10.8 12.1 12.1.8.2 1.6-.1 2-.8l1.3-2.3c.3-.6.2-1.3-.3-1.7l-3-2.3c-.5-.4-1.2-.3-1.7.1L13 13.7A11.5 11.5 0 0 1 8.3 9l1.5-1.5c.4-.5.5-1.2.1-1.7l-2.3-3c-.4-.5-1.1-.6-1.7-.3Z"/></svg>';
    button.addEventListener('click', () => openSupport('停靠式 400 客服入口', button));
    (container || document.body).prepend(button);
    return button;
  }

  function openSupport(context, invoker = document.activeElement) {
    const dialog = supportDialog();
    const contextNode = dialog.querySelector('[data-support-context]');
    if (contextNode) {
      contextNode.textContent = context || '正式 400 号码与服务时间需业务与 IT 确认。';
    }
    if (invoker instanceof global.HTMLElement && !dialog.contains(invoker)) supportInvoker = invoker;
    dialog.hidden = false;
    document.body.classList.add('support-dialog-open');
    dialog.querySelector('[data-support-close]')?.focus();
  }

  function closeSupport() {
    const dialog = document.querySelector('[data-support-dialog]');
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    document.body.classList.remove('support-dialog-open');
    const invoker = supportInvoker;
    supportInvoker = null;
    if (invoker?.isConnected) invoker.focus();
  }

  function bindSupportFallbacks() {
    document.querySelectorAll('[data-support-fallback]').forEach((node) => {
      if (node.dataset.supportBound) return;
      node.dataset.supportBound = 'true';
      if (!node.hasAttribute('role')) node.setAttribute('role', 'button');
      if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '0');
      const handler = (event) => {
        if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        openSupport(node.getAttribute('data-support-fallback'), node);
      };
      node.addEventListener('click', handler);
      node.addEventListener('keydown', handler);
    });
  }

  function ensureSupport(shell) {
    supportButton(shell?.querySelector('.app-footer'));
    supportDialog();
    bindSupportFallbacks();
  }

  function resetDragState() {
    dragState.active = false;
    dragState.startY = 0;
    dragState.startScrollTop = 0;
    dragState.moved = false;
  }

  function isDesktopStage() {
    return Boolean(isMobileManifestPage() && global.matchMedia?.('(pointer:fine)').matches && global.innerWidth >= 768);
  }

  function endDrag(event) {
    const scroll = activeScroll;
    const shell = scroll?.closest('.app-shell');
    if (scroll && activePointerId !== null) {
      try {
        if (scroll.hasPointerCapture?.(activePointerId)) scroll.releasePointerCapture(activePointerId);
      } catch {
        /* pointer capture may already be gone */
      }
    }

    const hasReleasePoint = Number.isFinite(event?.clientX) && Number.isFinite(event?.clientY);
    if (dragState.moved && hasReleasePoint) {
      suppressNextClick = true;
      suppressClickPoint = { x: event.clientX, y: event.clientY };
      clearTimeout(suppressClickTimer);
      suppressClickTimer = setTimeout(() => {
        suppressNextClick = false;
        suppressClickPoint = null;
      }, 400);
    } else if (dragState.moved) {
      suppressNextClick = false;
      suppressClickPoint = null;
      clearTimeout(suppressClickTimer);
    }

    shell?.classList.remove('is-dragging');
    document.body?.classList.remove('is-shell-dragging');
    activeScroll = null;
    activePointerId = null;
    resetDragState();
  }

  function setDesktopStage(shell) {
    const enabled = isDesktopStage();
    document.documentElement.classList.toggle('is-desktop-stage', enabled);
    document.body.classList.toggle('is-desktop-stage', enabled);
    shell.classList.toggle('is-desktop-stage', enabled);
    if (!enabled && dragState.active) endDrag();
  }

  function bindShellRuntime(shell) {
    const scroll = shell.querySelector('.app-scroll');
    if (!scroll) return;

    if (!scroll.hasAttribute('tabindex')) scroll.setAttribute('tabindex', '0');
    setDesktopStage(shell);

    if (!shell.dataset.shellRuntimeBound) {
      shell.dataset.shellRuntimeBound = 'true';
      global.addEventListener('resize', () => setDesktopStage(shell));
      global.matchMedia?.('(pointer:fine)').addEventListener?.('change', () => setDesktopStage(shell));
      global.addEventListener('blur', endDrag);
    }

    if (scroll.dataset.shellDragBound) return;
    scroll.dataset.shellDragBound = 'true';

    scroll.addEventListener('pointerdown', (event) => {
      if (!isDesktopStage() || event.button !== 0 || event.target.closest?.(CONTROL_SELECTOR)) return;
      activeScroll = scroll;
      activePointerId = event.pointerId;
      dragState.active = true;
      dragState.startY = event.clientY;
      dragState.startScrollTop = scroll.scrollTop;
      dragState.moved = false;
      scroll.setPointerCapture?.(event.pointerId);
    });

    scroll.addEventListener('pointermove', (event) => {
      if (!dragState.active || activeScroll !== scroll || event.pointerId !== activePointerId) return;
      const deltaY = event.clientY - dragState.startY;
      if (Math.abs(deltaY) <= DRAG_THRESHOLD && !dragState.moved) return;
      dragState.moved = true;
      shell.classList.add('is-dragging');
      document.body.classList.add('is-shell-dragging');
      scroll.scrollTop = dragState.startScrollTop - deltaY;
      event.preventDefault();
    });

    scroll.addEventListener('pointerup', endDrag);
    scroll.addEventListener('pointercancel', endDrag);

    scroll.addEventListener('keydown', (event) => {
      if (event.target.closest?.(CONTROL_SELECTOR)) return;
      const page = Math.max(1, Math.floor(scroll.clientHeight * 0.8));
      if (event.key === 'PageDown') scroll.scrollTop += page;
      else if (event.key === 'PageUp') scroll.scrollTop -= page;
      else if (event.key === 'Home') scroll.scrollTop = 0;
      else if (event.key === 'End') scroll.scrollTop = scroll.scrollHeight;
      else return;
      event.preventDefault();
    });
  }

  function bindBackControl(shell) {
    const control = shell.querySelector('[data-back-control]');
    if (control && !control.dataset.shellBound) {
      control.dataset.shellBound = 'true';
      control.addEventListener('click', goBack);
    }
  }

  function ensureHeaderTitle(header) {
    if (document.body?.dataset?.suppressShellTitle === 'true') return;
    if (header.querySelector('h1,.ptitle,.ft,[data-shell-title]')) return;
    const entry = currentManifestEntry();
    if (!entry?.title) return;
    const title = document.createElement('div');
    title.className = 'app-header__title';
    title.setAttribute('data-shell-title', '');
    title.textContent = entry.title;
    header.appendChild(title);
  }

  function tabbarMarkup() {
    return PRIMARY_TABS.map((tab) => {
      const icon = `<svg data-tab-icon aria-hidden="true" viewBox="0 0 24 24">${TAB_ICON_PATHS[tab.icon]}</svg>`;
      const iconMarkup = tab.code ? `<span class="circle">${icon}</span>` : icon;
      return `<button type="button" class="${tab.code ? 'tabcode' : 'tab'}" data-tab-target="${tab.file}">${iconMarkup}<span data-tab-label>${tab.label}</span></button>`;
    }).join('');
  }

  function ensureTabbar(footer) {
    let tabbar = footer.querySelector('.tabbar');
    if (!tabbar) {
      tabbar = document.createElement('nav');
      tabbar.className = 'tabbar';
      tabbar.dataset.shellGenerated = 'true';
      tabbar.innerHTML = tabbarMarkup();
      footer.appendChild(tabbar);
    }

    tabbar.setAttribute('aria-label', '主导航');
    const current = currentTabTarget(global.location.pathname.split('/').pop());
    Array.from(tabbar.querySelectorAll('.tab,.tabcode')).slice(0, PRIMARY_TABS.length).forEach((node, index) => {
      const tab = PRIMARY_TABS[index];
      node.dataset.tabTarget = tab.file;
      if (!node.matches('a,button')) {
        node.setAttribute('role', 'link');
        node.setAttribute('tabindex', '0');
      }
      node.classList.toggle('on', tab.file === current);
      if (tab.file === current) node.setAttribute('aria-current', 'page');
      else node.removeAttribute('aria-current');
      if (node.dataset.shellTabBound) return;
      node.dataset.shellTabBound = 'true';
      const navigate = (event) => {
        if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        global.location.href = tab.file;
      };
      node.addEventListener('click', navigate);
      node.addEventListener('keydown', navigate);
    });
  }

  function normalizeShell(shell) {
    const header = shell.querySelector('.app-header');
    const scroll = shell.querySelector('.app-scroll');
    const footer = shell.querySelector('.app-footer');
    if (!header || !scroll || !footer) return;
    bindShellRuntime(shell);

    shell.querySelectorAll('header > a:first-child, a.back').forEach((node) => {
      if (node.textContent.trim() === '‹') node.remove();
    });

    for (const node of Array.from(scroll.children)) {
      if (node.matches?.('.status,.topbar,header,.ptitle,.fhead,.ft')) header.appendChild(node);
      else if (node.matches?.('.tabbar,.footer-bar,.bottombar,footer.footer')) footer.appendChild(node);
    }

    ensureHeaderTitle(header);
    ensureTabbar(footer);
    bindBackControl(shell);
    bindSupportFallbacks();
    const current = currentTabTarget(global.location.pathname.split('/').pop());
    shell.dataset.currentTab = current || '';
    if (current) document.documentElement.dataset.currentTab = current;
    else delete document.documentElement.dataset.currentTab;
    markReady(shell);
  }

  function init() {
    if (!document?.body || !isMobileManifestPage()) return;

    const existingShell = document.querySelector('[data-app-shell]');
    if (existingShell) {
      normalizeShell(existingShell);
      ensureSupport(existingShell);
      return;
    }

    const shell = document.createElement('div');
    const header = document.createElement('div');
    const scroll = document.createElement('main');
    const footer = document.createElement('div');
    shell.className = 'app-shell';
    shell.setAttribute('data-app-shell', '');
    header.className = 'app-header';
    scroll.className = 'app-scroll';
    footer.className = 'app-footer';

    header.appendChild(backButton());
    for (const node of Array.from(document.body.children)) {
      if (node.matches?.('script')) continue;
      if (node.matches?.('.status,.topbar,body > header')) header.appendChild(node);
      else if (node.matches?.('.tabbar,.footer-bar,.bottombar,footer.footer')) footer.appendChild(node);
      else scroll.appendChild(node);
    }

    shell.append(header, scroll, footer);
    document.body.prepend(shell);
    normalizeShell(shell);
    ensureSupport(shell);
  }

  document.addEventListener('keydown', (event) => {
    const dialog = document.querySelector('[data-support-dialog]');
    if (event.key === 'Escape') {
      closeSupport();
      return;
    }
    if (event.key !== 'Tab' || !dialog || dialog.hidden) return;
    const controls = Array.from(dialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
      .filter((node) => node.getClientRects().length > 0);
    if (!controls.length) return;
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!suppressNextClick) return;
    const nearDragRelease = suppressClickPoint
      && Math.hypot(event.clientX - suppressClickPoint.x, event.clientY - suppressClickPoint.y) <= 16;
    suppressNextClick = false;
    suppressClickPoint = null;
    clearTimeout(suppressClickTimer);
    if (!nearDragRelease) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  window.AmplifonShell = { init, goBack, openSupport, dragState };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
