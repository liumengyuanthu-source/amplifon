(function attachReferralDemo(global) {
  'use strict';

  function ensureShareSheet() {
    let sheet = document.querySelector('[data-share-sheet]');
    if (sheet) return sheet;
    sheet = document.createElement('div');
    sheet.className = 'referral-share-sheet';
    sheet.hidden = true;
    sheet.setAttribute('data-share-sheet', '');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'referral-share-title');
    sheet.innerHTML = `
      <div class="referral-share-sheet__panel">
        <div class="referral-share-sheet__handle" aria-hidden="true"></div>
        <h2 id="referral-share-title">演示分享</h2>
        <p>仅展示分享路径与状态反馈，不会调用微信、相册或真实联系人。</p>
        <div class="referral-share-sheet__actions">
          <button type="button" data-demo-share="friend">微信好友（演示）</button>
          <button type="button" data-demo-share="album">保存相册（演示）</button>
        </div>
        <button type="button" class="referral-share-sheet__close" data-share-close>取消</button>
      </div>`;
    document.body.appendChild(sheet);
    return sheet;
  }

  function openShareSheet() {
    const sheet = ensureShareSheet();
    sheet.hidden = false;
    document.body.classList.add('referral-share-open');
    sheet.querySelector('[data-demo-share]')?.focus();
  }

  function closeShareSheet() {
    const sheet = document.querySelector('[data-share-sheet]');
    if (!sheet) return;
    sheet.hidden = true;
    document.body.classList.remove('referral-share-open');
  }

  function init() {
    const shareTrigger = document.querySelector('[data-action="share"]');
    if (!shareTrigger || !document.querySelector('[data-referral-poster]')) return;
    ensureShareSheet();
    shareTrigger.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openShareSheet();
      }
    });
  }

  document.addEventListener('click', (event) => {
    const remindTrigger = event.target.closest('[data-remind-friend]');
    if (remindTrigger) {
      event.preventDefault();
      remindTrigger.dataset.demoReminded = 'true';
      remindTrigger.textContent = '已记录提醒（演示）';
      global.AmplifonToast?.('演示环境：已记录提醒意图，不会发送真实消息');
      return;
    }
    if (event.target.closest('[data-action="share"]') && document.querySelector('[data-referral-poster]')) {
      event.preventDefault();
      openShareSheet();
      return;
    }
    if (event.target.closest('[data-share-close]') || event.target.matches('[data-share-sheet]')) {
      closeShareSheet();
      return;
    }
    if (event.target.closest('[data-demo-share]')) {
      global.AmplifonToast?.('演示环境：已记录分享意图，不会发送真实消息');
      closeShareSheet();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeShareSheet();
  });

  global.AmplifonReferralDemo = { openShareSheet, closeShareSheet };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window);
