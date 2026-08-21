/* Figma-facing state adapter. Rendering layers read the demo store only. */
(function attachFigmaState(global) {
  'use strict';

  var FIXTURES = { guest: 'GUEST', member: 'MEMBER', invitee: 'INVITEE' };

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
    setText('[data-tier-label]', identity.tierLabel || '待验证');
    setText('[data-inviter-context]', isInvitee ? '由王阿姨邀请' : '');
    setText('[data-identity-initial]', (identity.displaySalutation || identity.wechatNickname || '安').slice(0, 1));

    setVisible('[data-member-private]', isMember);
    setVisible('[data-guest-only]', isGuest);
    setVisible('[data-invitee-only]', isInvitee);
    setVisible('[data-nonmember-only]', !isMember);
    return identity;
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

  global.AmplifonFigmaState = {
    getState: function () { return global.AmplifonDemoStore.getState(); },
    getIdentity: function () { return global.AmplifonDemoStore.getDisplayIdentity(); },
    renderIdentity: renderIdentity,
    initializeIdentity: initializeIdentity,
    verifyMember: verifyMember
  };

  global.addEventListener && global.addEventListener('amplifon-demo-change', function () {
    if (global.AmplifonDemoStore) renderIdentity(global.AmplifonDemoStore.getDisplayIdentity());
  });
})(window);
