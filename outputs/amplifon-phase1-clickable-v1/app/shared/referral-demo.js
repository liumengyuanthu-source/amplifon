(function attachReferralDemo(global) {
  'use strict';
  if (!global.document || !global.AmplifonDemoStore) return;
  const screenId = global.document.body?.dataset?.screenId || '';
  const applicable = ['MP-REFERRAL-01','MP-REFERRAL-02','MP-REFERRAL-03','MP-REFERRAL-04','MP-POINTS-01'];
  if (!applicable.includes(screenId)) return;

  const nextStages = ['VIEWED','AUTHORIZED','BOUND','ARRIVED','TESTED','PURCHASED','REWARDED'];
  const stageLabels = { CREATED:'已创建', SHARED:'已分享', VIEWED:'已打开', AUTHORIZED:'已授权', BOUND:'已绑定', ARRIVED:'已到店', TESTED:'已测听', PURCHASED:'已购机', REWARDED:'已到账', CLAWED_BACK:'已扣回' };
  const style = global.document.createElement('style');
  style.textContent = `.ref-demo{position:relative;z-index:40;margin:10px 20px;padding:10px 12px;border:1px solid #ead9dc;border-radius:14px;background:rgba(255,255,255,.97);box-shadow:0 8px 22px rgba(37,22,26,.12);font-family:"PingFang SC",sans-serif}.ref-demo__top{display:flex;flex-wrap:wrap;gap:5px 8px;align-items:center;font-size:10px;color:#746b6d}.ref-demo__top b{color:#c51632;font-size:12px}.ref-demo__top span{margin-left:0}.ref-demo__actions{display:flex;gap:6px;margin-top:8px;overflow-x:auto}.ref-demo button{flex:0 0 auto;min-height:34px;padding:0 10px;border:1px solid #e7e1e2;border-radius:99px;background:#fff;color:#25161a;font-size:11px;font-weight:700}.ref-demo button[data-primary]{background:#c51632;color:#fff;border-color:#c51632}.ref-live{position:relative;z-index:4;margin:10px 20px;padding:13px 14px;border-radius:14px;background:#25161a;color:#fff;font-family:"PingFang SC",sans-serif}.ref-live__head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:11px}.ref-live__head b{color:#f3d9a4}.ref-live__steps{display:flex;gap:4px;margin-top:9px;overflow-x:auto}.ref-live__steps span{flex:0 0 auto;padding:4px 7px;border-radius:99px;background:#ffffff18;color:#ffffff99;font-size:9px}.ref-live__steps span.done{background:#3b8d5a;color:#fff}.ref-live__ledger{margin-top:8px;font-size:10px;line-height:1.5;color:#ffffffb8}`;
  global.document.head.append(style);
  const panel = global.document.createElement('section');
  panel.className = 'ref-demo';
  panel.setAttribute('aria-label','王阿姨转介绍演示控制器');
  global.document.documentElement.style.height = 'auto';
  global.document.documentElement.style.minHeight = '844px';
  global.document.documentElement.style.overflowY = 'auto';
  global.document.body.style.height = 'auto';
  global.document.body.style.minHeight = '844px';
  global.document.body.style.overflowY = 'auto';
  global.document.body.style.paddingBottom = '110px';
  const panelAnchor = global.document.querySelector('.back2,.ptitle,.topbar');
  panelAnchor?.insertAdjacentElement('afterend', panel) || global.document.body.prepend(panel);
  let detail = null;
  if (['MP-REFERRAL-04','MP-POINTS-01'].includes(screenId)) {
    detail = global.document.createElement('section');
    detail.className = 'ref-live';
    const anchor = global.document.querySelector('.back2,.ptitle,.topbar');
    anchor?.insertAdjacentElement('afterend', detail);
  }

  function render() {
    const state = global.AmplifonDemoStore.getState();
    const persona = state.personas.find((item) => item.personaId === state.activePersonaId);
    const next = nextStages.find((stage) => !state.referral.stages.some((item) => item.stage === stage));
    if (detail) {
      const reached = new Set(state.referral.stages.map((item) => item.stage));
      const latest = state.referral.stages[state.referral.stages.length - 1];
      const ledger = state.points.ledger.slice(0, 3).map((entry) => `${entry.amount > 0 ? '+' : ''}${entry.amount.toLocaleString('zh-CN')} ${entry.label}`).join(' · ');
      detail.innerHTML = `<div class="ref-live__head"><b>王阿姨实时演示</b><span>${stageLabels[state.referral.currentStage] || state.referral.currentStage} · ${latest?.sourceSystem || '待确认事实源'}</span><span>余额 ${state.points.availableBalance.toLocaleString('zh-CN')} / 待入账 ${state.points.pendingAmount.toLocaleString('zh-CN')}</span></div><div class="ref-live__steps">${['CREATED','SHARED','VIEWED','AUTHORIZED','BOUND','ARRIVED','TESTED','PURCHASED','REWARDED'].map((stage) => `<span class="${reached.has(stage) ? 'done' : ''}">${stageLabels[stage]}</span>`).join('')}</div><div class="ref-live__ledger">${ledger}</div>`;
    }
    panel.innerHTML = `<div class="ref-demo__top"><b>${persona.wechatNickname}</b><span>${persona.levelDisplayName} · ${persona.rewardMultiplier || '待配置'}×</span><span>${stageLabels[state.referral.currentStage] || state.referral.currentStage}</span><span>积分 ${state.points.availableBalance.toLocaleString('zh-CN')} · 待入账 ${state.points.pendingAmount.toLocaleString('zh-CN')}</span></div><div class="ref-demo__actions">${next ? `<button type="button" data-primary data-stage="${next}">推进：${stageLabels[next]}</button>` : ''}<button type="button" data-stage="CLAWED_BACK">模拟退机扣回</button><button type="button" data-reset>重置王阿姨链路</button></div>`;
    panel.querySelectorAll('[data-stage]').forEach((button) => button.addEventListener('click', () => { global.AmplifonDemoStore.advance(button.dataset.stage); render(); }));
    panel.querySelector('[data-reset]')?.addEventListener('click', () => { global.AmplifonDemoStore.reset(); render(); });
  }
  render();
  global.addEventListener?.('amplifon-demo-change', render);
})(window);
