(function (global) {
  'use strict';

  const nav = Object.freeze({ '首页': 'home.html', '服务': 'service.html', '会员码': 'code.html', '权益': 'benefits.html', '我的': 'me.html' });
  const actions = Object.freeze({
    '查看详情': { kind: 'route', target: 'service.html' },
    '生成邀请海报': { kind: 'operation', operationId: 'createInvitation', target: 'r2.html', successTitle: '邀请海报已生成' },
    '生成我的邀请海报': { kind: 'operation', operationId: 'createInvitation', target: 'r2.html', successTitle: '邀请海报已生成' },
    '去推荐': { kind: 'route', target: 'r1.html' },
    '立即预约': { kind: 'info', title:'现有预约入口', body:'生产环境沿用现有预约能力；本次不重做新的预约、排班、改期或取消链。接口路径待 IT 提供。' },
    '预约到店服务': { kind: 'info', title:'现有预约入口', body:'生产环境沿用现有预约能力；本次不重做新的预约流程。' },
    '改期': { kind: 'info', title:'现有预约入口', body:'改期继续由现有预约能力承接，本次不新增改期流程。' },
    '去使用': { kind: 'phase2-boundary', capability: '权益核销' },
    '积分商城': { kind: 'route', target: 'mall.html' },
    '我的产品': { kind: 'route', target: 'products.html' },
    '寻找门店': { kind: 'route', target: 'stores.html' },
    '附近门店': { kind: 'route', target: 'stores.html' },
    '听力档案': { kind: 'operation', operationId: 'getServiceSummary', successTitle: '听力档案已读取（示例）' },
    '联系验配师': { kind: 'store-contact' },
    '一键拨打门店电话': { kind: 'store-contact' },
    '关注安湃声公众号': { kind: 'info', title: '关注公众号', body: '演示环境不唤起真实微信关注页；生产跳转方式待确认。' },
    '我的订单': { kind: 'info', title: '我的订单', body: '订单入口视觉沿用源设计，订单系统和查询接口待确认。' },
    '使用帮助': { kind: 'info', title: '使用帮助', body: '帮助内容、客服渠道和服务时段待确认。' },
    '接受邀请': { kind: 'operation', operationId: 'bindReferral', target: 'r4.html', successTitle: '邀请关系已提交' },
    '手机号一键授权': { kind: 'operation', operationId: 'bindReferral', target: 'r4.html', successTitle: '邀请关系已提交' },
    '我的邀请进度': { kind: 'route', target: 'r4.html' },
    '积分明细': { kind: 'route', target: 'points.html' },
    '发给微信好友': { kind: 'demo-share', channel:'WECHAT_FRIEND', successTitle: '微信好友分享已模拟' },
    '生成朋友圈海报': { kind: 'demo-share', channel:'MOMENTS_POSTER', successTitle: '朋友圈海报已生成（示例）' },
    '保存到相册': { kind: 'demo-share', channel:'SAVE_ALBUM', successTitle: '保存到相册已模拟' },
    '复制邀请码': { kind: 'demo-share', channel:'COPY_CODE', successTitle: '邀请码已复制（示例）' },
    '活动规则': { kind: 'operation', operationId: 'getReferralRules', successTitle: '活动规则已读取（示例）' },
    '先逛逛': { kind: 'route', target: 'home.html' },
    '提醒好友': { kind: 'operation', operationId: 'getReferralProgress', successTitle: '提醒已准备（示例）' },
    '查看商品': { kind:'route', target:'mall-product.html' },
    '确认兑换': { kind:'route', target:'mall-confirm.html' },
    '管理地址': { kind:'route', target:'mall-address.html' }
  });
  const states = Object.freeze(['default', 'loading', 'empty', 'error', 'permission-denied', 'expired', 'duplicate-binding', 'success']);
  const config = Object.freeze({ nav, actions, states, phase2Fallback: '联系门店' });
  global.AmplifonPrototypeConfig = config;

  if (!global.document?.addEventListener) return;

  const screenBackRoutes = { 'MP-REFERRAL-02': 'r1.html', 'MP-REFERRAL-04': 'r1.html', 'MP-POINTS-01': 'benefits.html' };
  const stateCopy = {
    loading: ['正在加载', '正在读取示例数据；真实响应时间与 SLA 待确认。', '…'],
    empty: ['暂无记录', '当前没有可展示的数据。接入真实接口后按业务空态处理。', '○'],
    error: ['暂时无法加载', '请稍后重试，或联系门店获得帮助。真实错误码待确认。', '!'],
    'permission-denied': ['暂无访问权限', '当前角色无权查看或执行此操作；权限由后端再次校验。', '×'],
    expired: ['内容已失效', '会员码、邀请链接或报表链接已过期，请刷新后重试。', '↻'],
    'duplicate-binding': ['已存在邀请关系', '该手机号已有有效绑定，不能重复建立介绍关系。处理规则待确认。', '='],
    success: ['操作已完成', '这是可点击原型的成功示例；最终结果以后端返回为准。', '✓']
  };

  function go(target) {
    global.location.href = target;
  }

  function closeSheet(sheet) {
    sheet.classList.remove('is-open');
    global.setTimeout(() => sheet.remove(), 180);
  }

  function showSheet({ eyebrow = 'PHASE 1 PROTOTYPE', title, body, icon = 'i', primaryLabel = '知道了', onPrimary, secondaryLabel = '关闭', onSecondary, meta = '示例数据 · 接口、字段与系统来源待确认' }) {
    const scrim = global.document.createElement('div');
    scrim.className = 'delivery-scrim';
    scrim.dataset.prototypeSheet = 'true';
    scrim.innerHTML = `<section class="delivery-sheet" role="dialog" aria-modal="true" aria-labelledby="delivery-title"><div class="delivery-state-icon">${icon}</div><div class="delivery-sheet__eyebrow">${eyebrow}</div><h2 id="delivery-title">${title}</h2><p>${body}</p><div class="delivery-sheet__meta">${meta}</div><div class="delivery-sheet__actions"><button type="button" data-secondary>${secondaryLabel}</button><button type="button" data-primary>${primaryLabel}</button></div></section>`;
    global.document.body.appendChild(scrim);
    global.requestAnimationFrame(() => scrim.classList.add('is-open'));
    scrim.querySelector('[data-secondary]').addEventListener('click', () => { if (onSecondary) onSecondary(); closeSheet(scrim); });
    scrim.querySelector('[data-primary]').addEventListener('click', () => { if (onPrimary) onPrimary(); closeSheet(scrim); });
    scrim.addEventListener('click', (event) => { if (event.target === scrim) closeSheet(scrim); });
    scrim.querySelector('[data-primary]').focus();
    return scrim;
  }

  function showState(state) {
    if (state === 'default') return;
    const [title, body, icon] = stateCopy[state] || stateCopy.error;
    const sheet = showSheet({ title, body, icon, primaryLabel: state === 'error' ? '重试' : '返回页面' });
    if (state === 'loading') {
      sheet.querySelector('.delivery-state-icon').innerHTML = '<span class="delivery-spinner" aria-label="加载中"></span>';
      sheet.querySelector('[data-primary]').textContent = '取消';
    }
  }

  function showBoundary(capability) {
    showSheet({
      eyebrow: 'PHASE 2 BOUNDARY',
      title: `${capability}暂不在 Phase 1 实现`,
      body: '本期不进入新的预约或完整权益核销链。现有能力继续由原系统承接；您仍可联系门店完成服务。',
      icon: '2',
      primaryLabel: '联系门店',
      secondaryLabel: '继续浏览',
      onPrimary: () => showSheet({ title: '联系门店', body: '演示环境不发起真实电话。生产号码与呼叫方式待确认。', icon: '☎' }),
      meta: 'Phase 2 reference-only · 不代表本期开发承诺'
    });
  }

  async function runOperation(action) {
    const loading = showSheet({ title: '正在处理', body: '正在执行可切换的 mock 请求。', icon: '…', primaryLabel: '取消' });
    loading.querySelector('.delivery-state-icon').innerHTML = '<span class="delivery-spinner" aria-label="加载中"></span>';
    const query = new URLSearchParams(global.location.search);
    const outcome = query.get('outcome') || 'success';
    const response = await global.AmplifonMockApi.request(action.operationId, {}, { outcome, delay: 260 });
    closeSheet(loading);
    global.setTimeout(() => {
      if (response.status === 'mock') {
        if (action.operationId === 'createInvitation') global.AmplifonDemoStore?.track?.('referral_invite_generate', { invitationId:response.data?.invitationId || response.data?.invitation_id });
        if (action.operationId === 'bindReferral') {
          for (const stage of ['VIEWED','AUTHORIZED','BOUND']) global.AmplifonDemoStore?.advance?.(stage);
        }
        showSheet({ title: action.successTitle || '操作已完成', body: '本次使用演示数据完成，生产规则与返回字段以后端契约确认结果为准。', icon: '✓', primaryLabel: action.target ? '继续' : '完成', onPrimary: action.target ? () => go(action.target) : undefined });
      } else {
        const key = response.status === 'permission-denied' ? 'permission-denied' : response.status === 'empty' ? 'empty' : 'error';
        showState(key);
      }
    }, 190);
  }

  function actionForText(text) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    return Object.entries(actions).find(([label]) => normalized === label || normalized.includes(label));
  }

  function makeInteractive(element, label, handler) {
    if (!element || element.dataset.prototypeAction) return;
    element.dataset.prototypeAction = label;
    if (element.matches('.tab')) element.style.minHeight = '44px';
    element.setAttribute('role', element.tagName === 'BUTTON' || element.tagName === 'A' ? element.getAttribute('role') || '' : 'button');
    if (!element.matches('button,a,input,select,textarea')) element.tabIndex = 0;
    element.addEventListener('click', (event) => { event.preventDefault(); handler(); });
    element.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handler(); } });
  }

  function wireNavigation() {
    global.document.querySelectorAll('.tab,.tabcode').forEach((element) => {
      const label = element.textContent.replace(/\s+/g, '').trim();
      if (nav[label]) makeInteractive(element, `nav:${label}`, () => go(nav[label]));
    });
  }

  function wireActions() {
    const promoteSelector = {
      '生成邀请海报': '.banner,.cta', '生成我的邀请海报': '.cta', '立即预约': '.care,.hero', '去推荐': '.rec', '去使用': '.cpn',
      '积分商城': '.mall', '我的产品': '.li,.product-entry', '寻找门店': '.li,.store-entry', '附近门店': '.care,.store-entry', '关注安湃声公众号': '.li', '我的订单': '.li', '使用帮助': '.li'
    };
    const candidates = [...global.document.querySelectorAll('button,a,[class]')]
      .filter((element) => !element.closest('.tabbar') && element.children.length <= 3)
      .sort((a, b) => a.textContent.length - b.textContent.length);
    const claimed = new Set();
    for (const element of candidates) {
      const match = actionForText(element.textContent);
      if (!match || claimed.has(match[0])) continue;
      const [label, action] = match;
      const target = promoteSelector[label] ? element.closest(promoteSelector[label]) || element : element;
      makeInteractive(target, label, () => {
        if (action.kind === 'route') go(action.target);
        else if (action.kind === 'phase2-boundary') showBoundary(action.capability);
        else if (action.kind === 'store-contact') showSheet({ title: '联系门店', body: '演示环境不发起真实电话。生产门店号码、呼叫方式与服务时间待确认。', icon: '☎' });
        else if (action.kind === 'info') showSheet({ title: action.title, body: action.body, icon: 'i' });
        else if (action.kind === 'demo-share') {
          const updated = global.AmplifonDemoStore?.share?.(action.channel);
          const persona = updated?.personas?.find((item) => item.personaId === updated.activePersonaId);
          showSheet({ title:action.successTitle, body:`已记录渠道 ${action.channel}。好友看到的邀请人名称为微信昵称「${persona?.wechatNickname || '待授权昵称'}」，不使用会员姓名作分享主键。`, icon:'✓', meta:'可交互演示 · 真实微信回调、授权与失败码待 IT 提供' });
        }
        else runOperation(action);
      });
      claimed.add(label);
    }
    const screenId = global.document.body.dataset.screenId;
    const back = global.document.querySelector('.back2');
    if (back && screenBackRoutes[screenId]) makeInteractive(back, 'back', () => go(screenBackRoutes[screenId]));
    const points = [...global.document.querySelectorAll('.points,.rights')][0];
    if (points) makeInteractive(points, '积分明细', () => go('points.html'));
    const progress = global.document.querySelector('.prog');
    if (progress) makeInteractive(progress, '我的邀请进度', () => go('r4.html'));
    const memberCodeBack = global.document.querySelector('.fback');
    if (memberCodeBack) makeInteractive(memberCodeBack, 'back', () => go('home.html'));
    const memberCode = global.document.querySelector('.qrwrap');
    if (memberCode) makeInteractive(memberCode, '刷新会员码', () => runOperation({ operationId:'refreshMemberCode', successTitle:'会员码已刷新（示例）' }));
  }

  function addEvidenceLabel() {
    const badge = global.document.createElement('div');
    badge.className = 'delivery-evidence';
    badge.textContent = '示例数据 · 待接口确认';
    badge.setAttribute('aria-label', '当前页面使用示例数据，接口待确认');
    global.document.body.appendChild(badge);
  }

  global.document.addEventListener('DOMContentLoaded', () => {
    wireNavigation();
    wireActions();
    const query = new URLSearchParams(global.location.search);
    if (query.get('evidence') === '1') addEvidenceLabel();
    showState(query.get('state') || 'default');
  });
})(window);
