/* Figma-facing state adapter. Rendering layers read the demo store only. */
(function attachFigmaState(global) {
  'use strict';

  var FIXTURES = { guest: 'GUEST', member: 'MEMBER', invitee: 'INVITEE' };
  var commerceFixture = null;

  function nodes(selector) {
    return global.document ? global.document.querySelectorAll(selector) : [];
  }

  function setText(selector, value) {
    nodes(selector).forEach(function (node) { node.textContent = value == null ? '' : String(value); });
  }

  function setVisible(selector, visible) {
    nodes(selector).forEach(function (node) {
      node.hidden = !visible;
      node.setAttribute('aria-hidden', visible ? 'false' : 'true');
    });
  }

  function renderIdentity(identity) {
    if (!identity || !global.document || !global.document.body) return identity;
    var mode = String(identity.mode || 'GUEST').toLowerCase();
    var isMember = mode === 'member';
    var isGuest = mode === 'guest';
    var isInvitee = mode === 'invitee';

    global.document.body.setAttribute('data-identity-mode', mode);
    setText('[data-display-salutation]', identity.displaySalutation || identity.wechatNickname || '您好');
    setText('[data-wechat-nickname]', identity.wechatNickname || '');
    nodes('[data-tier-label]').forEach(function (node) {
      var label = identity.tierLabel || '待验证';
      node.textContent = node.getAttribute('data-tier-display') === 'short'
        ? label.replace(/会员$/u, '')
        : label;
    });
    setText('[data-inviter-context]', isInvitee ? '由王阿姨邀请' : '');
    setText('[data-identity-initial]', (identity.displaySalutation || identity.wechatNickname || '安').slice(0, 1));

    setVisible('[data-member-private]', isMember);
    setVisible('[data-guest-only]', isGuest);
    setVisible('[data-invitee-only]', isInvitee);
    setVisible('[data-nonmember-only]', !isMember);
    if (global.AmplifonDemoStore) renderPersonalSummary(global.AmplifonDemoStore.getState());
    return identity;
  }

  function renderPersonalSummary(state) {
    var card = global.document && global.document.querySelector('[data-latest-redemption]');
    if (!card || !state) return;
    var order = state.mall && state.mall.orders && state.mall.orders[0];
    var visible = state.identity.mode === 'MEMBER' && Boolean(order);
    card.hidden = !visible;
    card.style.display = visible ? '' : 'none';
    card.setAttribute('aria-hidden', visible ? 'false' : 'true');
    if (!visible) return;
    setText('[data-latest-order-id]', order.orderId);
    setText('[data-latest-order-status]', '兑换申请已记录（本地演示）');
    setText('[data-latest-order-points]', '-' + formatPoints(order.points) + ' 积分');
  }

  function initializeIdentity() {
    var store = global.AmplifonDemoStore;
    if (!store) return null;
    var fixture = null;
    try { fixture = new global.URLSearchParams(global.location.search).get('identity'); } catch (error) {}
    if (fixture && FIXTURES[fixture.toLowerCase()]) store.setIdentity(FIXTURES[fixture.toLowerCase()]);
    return renderIdentity(store.getDisplayIdentity());
  }

  function verifyMember() {
    var store = global.AmplifonDemoStore;
    if (!store) return null;
    var state = store.verifyMember();
    renderIdentity(store.getDisplayIdentity());
    global.AmplifonAnalytics && global.AmplifonAnalytics.track('identity_verify_demo', {
      sourceMode: state.identity.referralInviterId ? 'INVITEE' : 'GUEST'
    });
    return state;
  }

  function formatPoints(value) {
    return Number(value || 0).toLocaleString('zh-CN');
  }

  function commerceAccessState(isMember) {
    if (!global.document) return;
    var page = global.document.body && global.document.body.dataset.screenId;
    if (['MP-POINTS-01', 'MP-MALL-01', 'MP-MALL-PRODUCT-01', 'MP-MALL-CONFIRM-01', 'MP-MALL-ADDRESS-01'].indexOf(page) === -1) return;
    var privateSelectors = ['[data-member-private]'];
    if (page === 'MP-MALL-01') privateSelectors.push('.balance');
    if (page === 'MP-MALL-CONFIRM-01') privateSelectors.push('[data-address-entry]', '[data-before]');
    if (page === 'MP-MALL-ADDRESS-01') privateSelectors.push('.address-card');
    privateSelectors.forEach(function (selector) {
      nodes(selector).forEach(function (node) {
        var target = node.closest('.card') || node;
        target.hidden = !isMember;
        target.style.display = isMember ? '' : 'none';
        target.setAttribute('aria-hidden', isMember ? 'false' : 'true');
      });
    });

    var result = global.document.querySelector('[data-result]');
    if (result && (!isMember || !result.dataset.result)) {
      result.hidden = true;
      result.style.display = 'none';
    }

    var access = global.document.querySelector('[data-commerce-access]');
    if (!access) {
      var returnTarget = 'mall.html';
      access = global.document.createElement('section');
      access.className = 'commerce-access f-card';
      access.setAttribute('data-commerce-access', '');
      access.innerHTML = '<h2>请先验证会员身份</h2><p>访客和受邀新客可浏览商品，但不能查看会员余额、地址或订单，也不能消费会员积分。</p><a class="f-button button" data-return-to-mall href="' + returnTarget + '" style="display:grid;place-items:center;min-height:44px">返回积分商城</a>';
      global.document.querySelector('.app-scroll')?.prepend(access);
    }
    access.hidden = isMember;
    access.style.display = isMember ? 'none' : '';
    access.setAttribute('aria-hidden', isMember ? 'true' : 'false');
  }

  function renderCommerce() {
    var store = global.AmplifonDemoStore;
    if (!store) return null;
    var state = store.getState();
    var product = state.mall.catalog[state.mall.selectedSku];
    var address = state.mall.addresses[state.mall.addressId];
    if (!product) return state;
    var isMember = state.identity.mode === 'MEMBER';
    commerceAccessState(isMember);
    setText('[data-price]', formatPoints(product.price));
    setText('[data-product-name]', product.name);
    nodes('[data-sku]').forEach(function (node) { node.dataset.sku = state.mall.selectedSku; });
    var button = global.document && global.document.querySelector('[data-confirm]');
    if (!isMember) {
      if (button) {
        button.setAttribute('aria-disabled', 'true');
        button.disabled = true;
      }
      setCommerceResult('unauthorized', '请先验证会员身份，访客与受邀新客不能消费会员积分。');
      var blockedNext = global.document && global.document.querySelector('[data-redemption-next]');
      if (blockedNext) blockedNext.hidden = true;
      return state;
    }

    var availableBalance = commerceFixture ? commerceFixture.availableBalance : state.points.availableBalance;
    var latestOrder = !commerceFixture && state.mall.lastRedemptionOrderId && store.getOrder(state.mall.lastRedemptionOrderId);
    var beforeBalance = latestOrder ? availableBalance + latestOrder.points : availableBalance;
    var afterBalance = latestOrder ? availableBalance : Math.max(0, availableBalance - product.price);
    setText('[data-demo-balance]', formatPoints(availableBalance));
    setText('[data-pending-points]', formatPoints(state.points.pendingAmount));
    setText('[data-before]', formatPoints(beforeBalance));
    setText('[data-after]', formatPoints(afterBalance));
    if (address) {
      setText('[data-address-recipient]', address.recipient);
      setText('[data-address-phone]', address.phoneMasked);
      setText('[data-address-region]', address.region);
      setText('[data-address-detail]', address.detailMasked);
    }
    var ledger = global.document && global.document.querySelector('[data-points-ledger]');
    if (ledger) {
      ledger.innerHTML = '';
      if (!state.points.transactions.length) {
        var empty = global.document.createElement('p');
        empty.textContent = '暂无本地演示兑换流水';
        ledger.appendChild(empty);
      } else {
        state.points.transactions.forEach(function (transaction) {
          var row = global.document.createElement('article');
          row.className = 'points-ledger__row';
          row.dataset.orderId = transaction.orderId || '';
          if (transaction.type === 'referral_reward') {
            row.dataset.referralId = transaction.referralId || '';
            row.dataset.rewardId = transaction.rewardId || '';
            row.innerHTML = '<div><b>推荐有礼奖励</b><small>关系 ' + (transaction.referralId || '待确认') + ' · 介绍人 ' + (transaction.inviterMemberId || '待确认') + ' · 受邀线索 ' + (transaction.inviteeLeadId || '待确认') + ' · 奖励 ' + (transaction.rewardId || '待确认') + '</small></div><strong>+' + formatPoints(transaction.points) + '</strong>';
          } else {
            row.innerHTML = '<div><b>兑换助听器电子干燥盒</b><small>本地演示订单 ' + (transaction.orderId || '') + '</small></div><strong>' + formatPoints(transaction.points) + '</strong>';
          }
          ledger.appendChild(row);
        });
      }
    }
    if (button) {
      button.setAttribute('aria-disabled', 'false');
      button.disabled = Boolean(button.dataset.processing === 'true' || latestOrder);
    }
    var next = global.document && global.document.querySelector('[data-redemption-next]');
    if (next) {
      next.hidden = !latestOrder;
      next.setAttribute('aria-hidden', latestOrder ? 'false' : 'true');
    }
    renderPersonalSummary(state);
    if (latestOrder) setCommerceResult('success', '兑换申请已记录（演示）· 本地演示', latestOrder);
    return state;
  }

  function setCommerceResult(type, message, order) {
    var result = global.document && global.document.querySelector('[data-result]');
    if (!result) return;
    result.dataset.result = type;
    result.hidden = false;
    result.style.display = '';
    result.classList.add('on');
    var suffix = order ? `订单 ${order.orderId} · ` : '';
    result.textContent = `${message} ${suffix}真实订单、库存与地址服务待 IT 接口对接。`;
  }

  function confirmRedemption(qty) {
    var store = global.AmplifonDemoStore;
    var button = global.document && global.document.querySelector('[data-confirm]');
    if (!store || !button || button.dataset.processing === 'true') return null;
    if (store.getState().identity.mode !== 'MEMBER') {
      setCommerceResult('unauthorized', '请先验证会员身份，访客与受邀新客不能消费会员积分。');
      return null;
    }
    button.dataset.processing = 'true';
    button.disabled = true;
    button.textContent = '处理中…';
    global.setTimeout(function () {
      try {
        if (commerceFixture && commerceFixture.availableBalance < store.getState().mall.catalog[store.getState().mall.selectedSku].price) {
          setCommerceResult('insufficient', '积分不足，继续积累积分后再兑换。');
          return;
        }
        var state = store.redeemPoints(store.getState().mall.selectedSku, qty || 1);
        var order = store.getOrder(state.mall.lastRedemptionOrderId);
        setCommerceResult('success', '兑换申请已记录（演示）· 本地演示', order);
      } catch (error) {
        var code = error && error.message;
        if (code === 'INSUFFICIENT_POINTS') setCommerceResult('insufficient', '积分不足，继续积累积分后再兑换。');
        else if (code === 'MEMBER_VERIFICATION_REQUIRED') setCommerceResult('unauthorized', '请先验证会员身份，访客与受邀新客不能消费会员积分。');
        else setCommerceResult('error', '本地演示未能完成兑换，请重试。');
      } finally {
        button.dataset.processing = 'false';
        button.textContent = '确认兑换';
        renderCommerce();
      }
    }, 160);
    return true;
  }

  function initializeCommerce() {
    var store = global.AmplifonDemoStore;
    if (!store) return null;
    var params = new global.URLSearchParams(global.location.search);
    if (params.get('reset') === '1') store.reset();
    initializeIdentity();
    commerceFixture = params.get('fixture') === 'low-balance' ? { availableBalance: 60 } : null;
    var button = global.document && global.document.querySelector('[data-confirm]');
    if (button && !button.dataset.commerceBound) {
      button.dataset.commerceBound = 'true';
      button.addEventListener('click', function () { confirmRedemption(1); });
    }
    return renderCommerce();
  }

  global.AmplifonFigmaState = {
    getState: function () { return global.AmplifonDemoStore.getState(); },
    getIdentity: function () { return global.AmplifonDemoStore.getDisplayIdentity(); },
    renderIdentity: renderIdentity,
    initializeIdentity: initializeIdentity,
    verifyMember: verifyMember,
    renderCommerce: renderCommerce,
    initializeCommerce: initializeCommerce,
    confirmRedemption: confirmRedemption
  };

  global.addEventListener && global.addEventListener('amplifon-demo-change', function () {
    if (global.AmplifonDemoStore) {
      renderIdentity(global.AmplifonDemoStore.getDisplayIdentity());
      renderCommerce();
    }
  });
})(window);
