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

  var HEARING_QUESTIONS = [
    { id: 'HEAR-Q1', text: '在安静环境中，您是否常需要别人重复？' },
    { id: 'HEAR-Q2', text: '看电视时，音量是否常被家人认为偏大？' },
    { id: 'HEAR-Q3', text: '多人交谈时，您是否较难听清？' }
  ];

  var STORE_FIXTURES = {
    'STORE-XUHUI-001': { name: '演示：徐汇门店', address: '上海市徐汇区演示路 1 号', hours: '09:00–18:00' },
    'STORE-JA-002': { name: '演示：静安门店', address: '上海市静安区演示路 1376 号', hours: '10:00–19:00' },
    'STORE-PD-003': { name: '演示：浦东新区门店', address: '上海市浦东新区世纪大道 8 号', hours: '10:00–18:00' },
    'STORE-SZ-003': { name: '演示：苏州工业园门店', address: '苏州市工业园区演示路 8 号', hours: '09:30–18:30' }
  };

  function referralFlowContext() {
    var params = new URLSearchParams(location.search);
    return {
      active: params.get('flow') === 'referral',
      inviteeLeadId: params.get('invitee') || null
    };
  }

  var referralContext = referralFlowContext();

  function trackLocal(eventName, payload) {
    if (window.AmplifonAnalytics && typeof window.AmplifonAnalytics.track === 'function') {
      return window.AmplifonAnalytics.track(eventName, payload || {});
    }
    if (window.AmplifonDemoStore && typeof window.AmplifonDemoStore.track === 'function') {
      return window.AmplifonDemoStore.track(eventName, payload || {});
    }
    return null;
  }

  // Local event payloads deliberately retain the DemoStore's camelCase names.
  // The handoff document maps these to production snake_case candidates only
  // after IT confirms the event schema, authentication and transport.
  function referralEventContext(storeId) {
    var state = window.AmplifonDemoStore && typeof window.AmplifonDemoStore.getState === 'function'
      ? window.AmplifonDemoStore.getState() : {};
    var referral = state.referral || {};
    var identity = state.identity || {};
    var store = state.store || {};
    return {
      source: 'referral',
      referralId: referral.referralId || null,
      inviteeLeadId: referral.inviteeLeadId || referralContext.inviteeLeadId || null,
      storeId: storeId || referral.storeId || store.selectedStoreId || null,
      identityMode: identity.mode || null,
      bindingStatus: identity.bindingStatus || null
    };
  }

  function setupHearingFlow() {
    var intro = document.querySelector('[data-hearing-intro]');
    var panel = document.querySelector('[data-hearing-question]');
    var result = document.querySelector('[data-hearing-result]');
    if (!intro || !panel || !result) return;

    var copy = document.querySelector('[data-hearing-copy]');
    var step = document.querySelector('[data-hearing-step]');
    var progress = document.querySelector('[data-hearing-progress]');
    var index = 0;
    var score = 0;

    function renderQuestion() {
      var question = HEARING_QUESTIONS[index];
      panel.querySelectorAll('[data-hearing-answer]').forEach(function (answer) {
        answer.classList.remove('on');
        answer.setAttribute('aria-pressed', 'false');
        answer.dataset.answerPending = 'false';
      });
      panel.dataset.hearingQuestionId = question.id;
      copy.textContent = question.text;
      step.textContent = '第 ' + (index + 1) + ' / ' + HEARING_QUESTIONS.length + ' 题';
      step.dataset.hearingStep = String(index + 1);
      progress.style.width = ((index + 1) / HEARING_QUESTIONS.length * 100) + '%';
    }

    function start() {
      index = 0;
      score = 0;
      intro.hidden = true;
      result.hidden = true;
      panel.hidden = false;
      result.dataset.hearingResult = 'pending';
      renderQuestion();
      trackLocal('hearing_test_start', { questionCount: HEARING_QUESTIONS.length, localOnly: true });
    }

    document.querySelector('[data-hearing-start]').addEventListener('click', start);
    document.querySelector('[data-hearing-restart]').addEventListener('click', start);
    panel.querySelectorAll('[data-hearing-answer]').forEach(function (button) {
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        if (button.dataset.answerPending === 'true') return;
        panel.querySelectorAll('[data-hearing-answer]').forEach(function (answer) {
          answer.classList.toggle('on', answer === button);
          answer.setAttribute('aria-pressed', answer === button ? 'true' : 'false');
          answer.dataset.answerPending = 'true';
        });
        globalThis.setTimeout(function () {
          score += Number(button.dataset.hearingAnswer);
          index += 1;
          if (index < HEARING_QUESTIONS.length) {
            renderQuestion();
            return;
          }

          panel.hidden = true;
          result.hidden = false;
          result.dataset.hearingResult = score >= 3 ? 'follow-up' : 'observe';
          document.querySelector('[data-hearing-score]').textContent = score + ' / 6';
          document.querySelector('[data-hearing-result-title]').textContent = score >= 3
            ? '建议进一步关注听力'
            : '建议持续关注听力变化';
          document.querySelector('[data-hearing-result-copy]').textContent = score >= 3
            ? '您的回答显示部分生活场景可能存在听力困扰，可查找门店或咨询 400 客服。'
            : '当前回答未显示明显困扰；如持续听不清，仍可查找门店或咨询 400 客服。';
          trackLocal('hearing_test_complete', {
            score: score,
            questionCount: HEARING_QUESTIONS.length,
            localOnly: true,
            result: result.dataset.hearingResult
          });
        }, 80);
      });
    });
  }

  function setupStoreList() {
    var list = document.querySelector('[data-store-list]');
    if (!list) return;
    var city = 'shanghai';
    var descending = false;
    var feedback = list.querySelector('[data-store-feedback]');

    if (referralContext.active) {
      document.body.dataset.referralFlow = 'true';
      document.body.dataset.pageTitle = '选择服务门店';
      var title = document.querySelector('[data-store-list-title]');
      if (title) title.textContent = '选择服务门店';
      var recommendedCard = list.querySelector('[data-store-card="STORE-XUHUI-001"]');
      if (recommendedCard) recommendedCard.dataset.defaultRecommended = 'true';
      trackLocal('store_list_view', referralEventContext());
      trackLocal('recommended_store_impression', referralEventContext('STORE-XUHUI-001'));
    }

    function applyFilters() {
      var cards = Array.from(list.querySelectorAll('[data-store-card]'));
      cards.sort(function (a, b) {
        var delta = Number(a.dataset.distance) - Number(b.dataset.distance);
        return descending ? -delta : delta;
      }).forEach(function (card) {
        list.insertBefore(card, feedback);
        card.hidden = card.dataset.city !== city;
      });
      var visibleCount = cards.filter(function (card) { return !card.hidden; }).length;
      var count = list.querySelector('[data-visible-store-count]');
      if (count) count.textContent = visibleCount + '家';
    }

    list.querySelectorAll('[data-city-option]').forEach(function (button) {
      button.addEventListener('click', function () {
        var switcher = button.closest('.city-switch');
        if (button.classList.contains('on') && switcher && !switcher.classList.contains('is-open')) {
          switcher.classList.add('is-open');
          return;
        }
        city = button.dataset.cityOption;
        list.querySelectorAll('[data-city-option]').forEach(function (option) {
          option.classList.toggle('on', option === button);
        });
        if (switcher) switcher.classList.remove('is-open');
        applyFilters();
      });
    });
    list.querySelector('[data-distance-sort]').addEventListener('click', function (event) {
      descending = !descending;
      event.currentTarget.setAttribute('aria-pressed', String(descending));
      event.currentTarget.textContent = descending ? '距离远优先' : '距离近优先';
      applyFilters();
    });
    applyFilters();
  }

  function setupStoreDetail() {
    var root = document.querySelector('[data-store-detail]');
    if (!root) return;
    var requestedId = new URLSearchParams(location.search).get('store');
    var storeId = STORE_FIXTURES[requestedId] ? requestedId : root.dataset.storeId;
    var fixture = STORE_FIXTURES[storeId] || STORE_FIXTURES['STORE-XUHUI-001'];
    root.dataset.storeId = storeId;
    document.querySelector('[data-store-name]').textContent = fixture.name;
    document.querySelector('[data-store-address]').textContent = fixture.address;
    document.querySelector('[data-store-hours]').textContent = fixture.hours;
    root.querySelectorAll('[data-store-action]').forEach(function (button) {
      button.dataset.storeId = storeId;
    });
  }

  function setupAppointmentEntry() {
    var entry = document.querySelector('[data-appointment-entry]');
    if (!entry || entry.dataset.appointmentReady === 'true') return;
    entry.dataset.appointmentReady = 'true';

    var params = new URLSearchParams(location.search);
    var requestedStoreId = params.get('store');
    var storeId = STORE_FIXTURES[requestedStoreId] ? requestedStoreId : 'STORE-XUHUI-001';
    entry.dataset.storeId = storeId;

    var fixture = STORE_FIXTURES[storeId];
    var storeName = document.querySelector('[data-appointment-store-name]');
    var storeAddress = document.querySelector('[data-appointment-store-address]');
    if (storeName) storeName.textContent = fixture.name.replace(/^演示：/, '');
    if (storeAddress) storeAddress.textContent = fixture.address;

    if (referralContext.active) trackLocal('appointment_page_view', referralEventContext(storeId));

    var confirm = document.querySelector('[data-appointment-confirm]');
    var boundary = document.querySelector('[data-appointment-boundary]');
    if (confirm && boundary) {
      confirm.addEventListener('click', function () {
        boundary.textContent = '后续沿用现有门店预约流程，本次原型不提交预约';
      });
    }

    window.addEventListener('load', function () {
      document.querySelector('.app-footer .tabbar')?.remove();
    }, { once: true });
  }

  function setupProductTabs() {
    var product = document.querySelector('[data-product-card]');
    var empty = document.querySelector('[data-product-empty]');
    if (!product || !empty) return;
    document.querySelectorAll('[data-product-tab]').forEach(function (button) {
      button.addEventListener('click', function () {
        var showCurrent = button.dataset.productTab === 'current';
        document.querySelectorAll('[data-product-tab]').forEach(function (tab) {
          tab.classList.toggle('on', tab === button);
        });
        product.hidden = !showCurrent;
        empty.hidden = showCurrent;
      });
    });
  }

  function storeFeedback(action, storeId) {
    var messages = {
      phone: '演示：门店联系信息待正式配置，未发起电话呼叫。',
      navigation: '演示：位置与路线仅作展示，未打开地图。',
      select: '演示：已设为服务门店，未创建、确认或同步预约。'
    };
    var feedback = document.querySelector('[data-store-feedback]');
    if (feedback) {
      feedback.textContent = messages[action] || '演示：已记录门店服务意向。';
      feedback.dataset.feedbackAction = action;
      feedback.dataset.storeId = storeId;
      feedback.scrollIntoView({ block: 'nearest' });
    }
    return messages[action];
  }

  function requestStoreIntent(actionNode, action) {
    var storeId = actionNode.dataset.storeId || actionNode.closest('[data-store-id]')?.dataset.storeId;
    if (!storeId) return;
    var message = storeFeedback(action, storeId);
    if (action === 'select') {
      if (referralContext.active && referralContext.inviteeLeadId
        && window.AmplifonDemoStore && typeof window.AmplifonDemoStore.bindInviteeLead === 'function'
        && window.AmplifonDemoStore.getState().referral.inviteeLeadId !== referralContext.inviteeLeadId) {
        window.AmplifonDemoStore.bindInviteeLead(referralContext.inviteeLeadId);
      }
      if (window.AmplifonDemoStore && typeof window.AmplifonDemoStore.selectServiceStore === 'function') {
        window.AmplifonDemoStore.selectServiceStore(storeId);
      }
      document.querySelectorAll('[data-store-action="select"]').forEach(function (button) {
        button.classList.toggle('on', button === actionNode);
      });
      if (referralContext.active) {
        trackLocal('store_selected', referralEventContext(storeId));
      }
    }
    trackLocal('store_intent', { storeId: storeId, action: action, demoOnly: true });
    if (window.AmplifonMockApi && typeof window.AmplifonMockApi.request === 'function') {
      window.AmplifonMockApi.request('store.intent', { storeId: storeId, action: action }).then(function (response) {
        if (!response || !response.ok) {
          var feedback = document.querySelector('[data-store-feedback]');
          if (feedback) feedback.textContent = '演示：门店意向记录失败，请咨询 400 客服。';
        }
      });
    }
    if (message) toast(message);
    if (action === 'select' && referralContext.active) {
      location.href = 'appointment.html?flow=referral&store=' + encodeURIComponent(storeId)
        + '&invitee=' + encodeURIComponent(referralContext.inviteeLeadId || '');
    }
  }

  /* Prototype-only identity fixtures write through the shared demo store. */
  if (window.AmplifonFigmaState && typeof window.AmplifonFigmaState.initializeIdentity === 'function') {
    window.AmplifonFigmaState.initializeIdentity();
  }

  setupHearingFlow();
  setupStoreList();
  setupStoreDetail();
  setupAppointmentEntry();
  setupProductTabs();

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

    /* 3) 演示动作：门店意向 / 分享 */
    var act = t.closest && t.closest('[data-action],[data-store-action]');
    if (act) {
      var type = act.getAttribute('data-action') || act.getAttribute('data-store-action');
      if (act.hasAttribute('data-store-action') && ['phone', 'navigation', 'select'].includes(type)) {
        e.preventDefault();
        requestStoreIntent(act, type);
      }
      else if (type === 'share' && document.body.dataset.screenId !== 'MP-REFERRAL-02') { toast('演示环境：将调起分享面板'); }
      return;
    }

    /* 4) data-nav 显式跳转 */
    var nav = t.closest && t.closest('[data-nav]');
    if (nav) {
      var to = nav.getAttribute('data-nav');
      if (to) { e.preventDefault(); location.href = to; }
      return;
    }

    /* 5) prototype-only identity verification */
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
