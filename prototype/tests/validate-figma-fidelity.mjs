import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOBILE_375 = { width: 375, height: 812, mobile: true };
const failures = [];

function fail(message) {
  failures.push(message);
}

const traceability = readFileSync(path.join(root, 'docs', 'figma-traceability.md'), 'utf8');
for (const screenId of ['MP-REFERRAL-02', 'MP-REFERRAL-03']) {
  if (!new RegExp(`\\| ${screenId} \\|[^\\n]*USER_REFERENCE`).test(traceability)) {
    fail(`${screenId} must retain USER_REFERENCE provenance`);
  }
}

function pageUrl(file, identity = 'member') {
  const url = new URL(pathToFileURL(path.join(root, 'screens', file)).href);
  url.searchParams.set('identity', identity);
  return url.href;
}

async function navigatePage(cdp, file, identity = 'member', requireIdentity = true) {
  await cdp.send('Page.navigate', { url: pageUrl(file, identity) });
  await cdp.waitFor(
    `${requireIdentity ? `document.body?.dataset.identityMode === ${JSON.stringify(identity)} && ` : ''}document.documentElement.dataset.shellReady === 'true'`,
    `${file} ${identity} fidelity fixture`,
  );
}

const cdp = await launchBrowser(root);
try {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: MOBILE_375.width,
    height: MOBILE_375.height,
    screenWidth: MOBILE_375.width,
    screenHeight: MOBILE_375.height,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await navigatePage(cdp, 'home.html');

  const audit = await cdp.evaluate(`(() => {
    const visible = (node) => {
      if (!node) return false;
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden'
        && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
    };
    const text = (selector) => document.querySelector(selector)?.innerText?.replace(/\\s+/g, ' ').trim() || '';
    const exactVisible = (value) => Array.from(document.querySelectorAll('body *'))
      .some((node) => visible(node) && node.innerText?.replace(/\\s+/g, ' ').trim() === value);
    const box = (selector) => {
      const node = document.querySelector(selector);
      if (!visible(node)) return null;
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    const tabbar = document.querySelector('.app-footer .tabbar');
    const tabButtons = Array.from(tabbar?.querySelectorAll('[data-tab-target]') || []);
    const support = document.querySelector('[data-support-button]');
    return {
      bodyText: document.body.innerText.replace(/\\s+/g, ' ').trim(),
      greeting: text('[data-identity-summary] h1'),
      serviceTitle: text('[data-home-service-card] h2'),
      serviceCta: exactVisible('查看门店'),
      referralTitle: text('[data-home-referral-title]'),
      referralMetrics: Array.from(document.querySelectorAll('[data-home-referral-metric]')).map((node) => node.innerText.replace(/\\s+/g, ' ').trim()),
      posterCta: exactVisible('生成邀请海报'),
      pointsValue: text('[data-demo-balance]'),
      expiry: text('[data-home-expiry]'),
      hasVisibleBack: visible(document.querySelector('[data-back-control]')),
      hasVisibleTopHelp: visible(document.querySelector('.top-action')),
      hasVisibleTier: visible(document.querySelector('[data-tier-label]')),
      supportText: support?.innerText.replace(/\\s+/g, ' ').trim() || '',
      supportSvgCount: support?.querySelectorAll('svg').length || 0,
      tabCount: tabButtons.length,
      tabSvgCount: tabButtons.filter((node) => node.querySelector('svg[data-tab-icon]')).length,
      tabLabels: tabButtons.map((node) => text.call(null, '[data-tab-target="' + node.dataset.tabTarget + '"] [data-tab-label]')),
      shell: box('[data-app-shell]'),
      header: box('.app-header'),
      footer: box('.app-footer'),
      scroll: box('.app-scroll'),
      scrollWidth: document.scrollingElement.scrollWidth,
      viewportWidth: innerWidth,
    };
  })()`);

  if (audit.greeting !== '上午好，王阿姨') fail(`首页问候应为“上午好，王阿姨”，实际为“${audit.greeting}”`);
  if (!audit.serviceTitle.includes('联系门店') || !audit.serviceTitle.includes('安排服务')) fail(`首页服务卡标题不完整：${audit.serviceTitle}`);
  if (!audit.serviceCta) fail('首页缺少可见的“查看门店”CTA');
  if (audit.referralTitle !== '推荐有礼 · 邀亲友') fail(`推荐卡标题应为“推荐有礼 · 邀亲友”，实际为“${audit.referralTitle}”`);
  const expectedMetrics = ['1.5X 奖励积分', '+7,500 好友测听', '+45,000 购买机器'];
  for (const metric of expectedMetrics) {
    if (!audit.referralMetrics.includes(metric)) fail(`推荐卡缺少指标：${metric}`);
  }
  if (!audit.posterCta) fail('推荐卡缺少可见的“生成邀请海报”CTA');
  if (audit.pointsValue !== '2,680') fail(`首页积分应显示 2,680，实际为“${audit.pointsValue}”`);
  if (audit.expiry !== '500分 · 30天后到期') fail(`首页到期提示不一致：${audit.expiry || '缺失'}`);
  if (audit.hasVisibleBack) fail('Figma 首页不应显示返回按钮');
  if (audit.hasVisibleTopHelp) fail('Figma 首页不应显示顶部问号按钮');
  if (audit.hasVisibleTier) fail('Figma 首页首屏不应显示会员等级标签');
  if (audit.supportText) fail(`400 悬浮按钮必须为纯图标，实际可见文字“${audit.supportText}”`);
  if (audit.supportSvgCount !== 1) fail(`400 悬浮按钮应包含 1 个电话 SVG，实际 ${audit.supportSvgCount}`);
  if (audit.tabCount !== 5 || audit.tabSvgCount !== 5) fail(`底部应有 5 个带 SVG 图标的 Tab，实际 ${audit.tabCount}/${audit.tabSvgCount}`);
  if (JSON.stringify(audit.tabLabels) !== JSON.stringify(['首页', '服务', '会员码', '权益', '我的'])) fail(`底部 Tab 文案不一致：${audit.tabLabels.join('/')}`);
  if (audit.scrollWidth !== audit.viewportWidth) fail(`375px 首页横向溢出：scrollWidth=${audit.scrollWidth}`);
  if (!audit.shell || !audit.footer || !audit.scroll) fail('首页壳、滚动区或固定底栏缺失');
  if (audit.footer && audit.footer.y + audit.footer.height > 813) fail('底部导航超出 375×812 视口');
  if (!failures.length) {
    await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', 'figma-home-member-375x812.png'));
  }

  const primaryPages = [
    {
      file: 'service.html',
      title: '服务',
      required: ['联系门店', '安排服务', '听力评估', '联系验配师'],
      forbidden: ['服务与听力', '寻找门店', '我的产品', '扫码异常'],
      selectors: ['[data-service-hearing]', '[data-service-specialist]'],
    },
    {
      file: 'code.html',
      title: '会员码',
      required: ['王阿姨', '金卡会员', '到店核销出示此码', '每30秒自动刷新', '向门店工作人员出示演示码', '5678', '会员信息已加密保护'],
      forbidden: ['静态演示会员码'],
      selectors: ['[data-member-identity-card]', '[data-member-qr]', '[data-member-phone-suffix]'],
    },
    {
      file: 'benefits.html',
      title: '权益',
      required: ['金卡会员', '有效期至 2026.12.31', '滚动 12 个月定级积分', '定级积分 43,000', '距白金卡还差 57,000 分', '2,680', '免费清洁保养', '检测评估礼', '满减券', '邀请好友免费检查听力', '积分商城'],
      forbidden: ['我的权益', '金卡权益', '去使用'],
      selectors: ['[data-loyalty-summary]', '[data-benefit-grid]', '[data-benefit-referral]', '[data-benefit-mall]'],
    },
    {
      file: 'me.html',
      title: '我的',
      required: ['爱听戏的王阿姨', '138****5678', '金卡', '2,680', '3', '我的订单', '待确认', '待发货', '待收货', '已完成', '售后', '我的推荐', '寻找门店', '听力测试', '延保服务', '会员权益', '客服中心'],
      forbidden: ['积分与账户', '需要人工协助？'],
      selectors: ['[data-me-summary]', '[data-me-orders]', '[data-me-services]'],
    },
  ];

  for (const contract of primaryPages) {
    await navigatePage(cdp, contract.file);
    const result = await cdp.evaluate(`(() => {
      const visible = (node) => {
        if (!node) return false;
        const rect = node.getBoundingClientRect(); const style = getComputedStyle(node);
        return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      };
      return {
        text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
        title: document.querySelector('.app-header :is(h1,.ft,[data-shell-title])')?.innerText?.trim() || '',
        back: visible(document.querySelector('[data-back-control]')),
        gear: visible(document.querySelector('.gear')),
        selectors: ${JSON.stringify(contract.selectors)}.map((selector) => visible(document.querySelector(selector))),
        tabs: document.querySelectorAll('.app-footer [data-tab-target] svg[data-tab-icon]').length,
      };
    })()`);
    if (result.title !== contract.title) fail(`${contract.file} 顶部标题应为“${contract.title}”，实际为“${result.title}”`);
    if (result.back) fail(`${contract.file} 是主 Tab 页面，不应显示返回按钮`);
    if (contract.file === 'me.html' && result.gear) fail('me.html Figma 首屏不应显示设置齿轮');
    for (const copy of contract.required) if (!result.text.includes(copy)) fail(`${contract.file} 缺少 Figma 文案：${copy}`);
    for (const copy of contract.forbidden) if (result.text.includes(copy)) fail(`${contract.file} 仍显示非 Figma 文案：${copy}`);
    contract.selectors.forEach((selector, index) => {
      if (!result.selectors[index]) fail(`${contract.file} 缺少可见结构：${selector}`);
    });
    if (result.tabs !== 5) fail(`${contract.file} 底部应有 5 个 SVG Tab，实际 ${result.tabs}`);
  }
  if (!failures.length) {
    for (const contract of primaryPages) {
      await navigatePage(cdp, contract.file);
      await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', `figma-${contract.file.replace('.html', '')}-member-375x812.png`));
    }
  }

  const secondaryPages = [
    {
      file: 'points.html', identity: 'member', requireIdentity: true, title: '积分明细',
      required: ['定级积分', '43,000', '可用积分', '2,680', '兑换礼品不影响您的金卡等级', '积分商城', '30 天后到期积分', '本地演示'],
      selectors: ['[data-tier-points]', '[data-points-summary]', '[data-points-program-note]', '[data-points-mall-card]', '[data-points-history]'],
    },
    {
      file: 'hearing-test.html', identity: 'guest', requireIdentity: false, title: '听力测试',
      required: ['一分钟了解', '当前听力状态', '3 题', '约 1 分钟', '本地演示', '开始测试', '不能代替专业听力检查或医学诊断'],
      selectors: ['[data-hearing-intro]', '[data-hearing-start]'],
    },
    {
      file: 'stores.html', identity: 'guest', requireIdentity: false, title: '寻找门店',
      required: ['上海市', '搜索门店或区域', '附近门店', '按距离排序', '徐汇门店', '静安门店', '浦东新区门店', '联系门店', '位置详情', '选择门店'],
      selectors: ['[data-store-search]', '[data-store-map]', '[data-store-card="STORE-XUHUI-001"]', '[data-store-card="STORE-JA-002"]', '[data-store-card="STORE-PD-003"]'],
    },
    {
      file: 'store-detail.html', identity: 'guest', requireIdentity: false, title: '门店详情',
      required: ['安湃声 · 门店', 'AMPLIFON STORE', '演示：徐汇门店', '待门店主数据接口返回', '待地图确认', '待电话配置', '查看联系方式', '查看门店位置', '选择为服务门店', '分享门店', '记录服务意向'],
      selectors: ['[data-store-detail]', '[data-detail-action="phone"]', '[data-detail-action="navigation"]', '[data-detail-action="select"]'],
    },
  ];

  for (const contract of secondaryPages) {
    await navigatePage(cdp, contract.file, contract.identity, contract.requireIdentity);
    const result = await cdp.evaluate(`(() => {
      const visible = (node) => {
        if (!node) return false;
        const rect = node.getBoundingClientRect(); const style = getComputedStyle(node);
        return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      };
      return {
        text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
        title: document.querySelector('.app-header :is(h1,.ft,.ptitle,[data-shell-title])')?.innerText?.trim() || '',
        back: visible(document.querySelector('[data-back-control]')),
        selectors: ${JSON.stringify(contract.selectors)}.map((selector) => visible(document.querySelector(selector))),
        scrollWidth: document.scrollingElement.scrollWidth,
      };
    })()`);
    if (result.title !== contract.title) fail(`${contract.file} 顶部标题应为“${contract.title}”，实际为“${result.title}”`);
    if (!result.back) fail(`${contract.file} 二级页必须显示返回按钮`);
    for (const copy of contract.required) if (!result.text.includes(copy)) fail(`${contract.file} 缺少 Figma 文案：${copy}`);
    contract.selectors.forEach((selector, index) => {
      if (!result.selectors[index]) fail(`${contract.file} 缺少可见结构：${selector}`);
    });
    if (result.scrollWidth !== MOBILE_375.width) fail(`${contract.file} 375px 横向溢出：${result.scrollWidth}`);
  }
  if (!failures.length) {
    for (const contract of secondaryPages) {
      await navigatePage(cdp, contract.file, contract.identity, contract.requireIdentity);
      await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', `figma-${contract.file.replace('.html', '')}-${contract.identity}-375x812.png`));
    }
  }

  const commercePages = [
    { file: 'mall.html', title: '积分商城', required: ['可用积分', '2,680', '搜索商品', '实物商品', '虚拟权益', '积分券券', '演示：干燥盒', '1,200 积分', '演示：清洁套装', '2,600 积分'], selectors: ['[data-commerce-balance]', '[data-commerce-search]', '[data-commerce-grid]', '[data-sku="SKU-DRYBOX-001"]'] },
    { file: 'mall-product.html', title: '商品详情', required: ['祖玛珑英国梨与小苍兰', '已兑换数量', '库存与最终价格待接口确认', '分享商品', '确认兑换'], selectors: ['[data-commerce-hero]', '[data-product-name]', '[data-redeem-entry]'], footerSelectors: ['[data-share-product]', '[data-redeem-entry]', '.tabbar'] },
    { file: 'mall-confirm.html', title: '确认兑换', required: ['兑换前余额', '本次扣减', '兑换后余额', '取消兑换', '确认兑换'], selectors: ['[data-before]', '[data-after]', '[data-confirm]'], footerSelectors: ['[data-cancel]', '[data-confirm]', '.tabbar'] },
    { file: 'mall-address.html', title: '收货地址', required: ['省/市/区', '上海市 徐汇区', '详细地址', '收货人', '手机号', '保存并返回'], selectors: ['[data-address-region]', '[data-address-detail]', '[data-address-recipient]', '[data-address-phone]', '[data-save-address]'] },
  ];
  for (const contract of commercePages) {
    await navigatePage(cdp, contract.file, 'member', true);
    const result = await cdp.evaluate(`(() => {
      const visible = (node) => { if (!node) return false; const rect=node.getBoundingClientRect(); const style=getComputedStyle(node); return !node.hidden && style.display!=='none' && style.visibility!=='hidden' && rect.width>0 && rect.height>0; };
      return { text:document.body.innerText.replace(/\\s+/g,' ').trim(), title:document.querySelector('.app-header :is(h1,.ft,.ptitle,[data-shell-title])')?.innerText?.trim()||'', back:visible(document.querySelector('[data-back-control]')), selectors:${JSON.stringify(contract.selectors)}.map((selector)=>visible(document.querySelector(selector))), footerBounds:${JSON.stringify(contract.footerSelectors || [])}.map((selector)=>{const node=document.querySelector(selector),rect=node?.getBoundingClientRect();return {selector,visible:visible(node),bottom:rect?.bottom||0,viewport:innerHeight};}), scrollWidth:document.scrollingElement.scrollWidth };
    })()`);
    if (result.title !== contract.title) fail(`${contract.file} 顶部标题应为“${contract.title}”，实际为“${result.title}”`);
    if (!result.back) fail(`${contract.file} 必须显示返回按钮`);
    for (const copy of contract.required) if (!result.text.includes(copy)) fail(`${contract.file} 缺少 Figma 文案：${copy}`);
    contract.selectors.forEach((selector,index)=>{ if(!result.selectors[index]) fail(`${contract.file} 缺少可见结构：${selector}`); });
    result.footerBounds.forEach((item)=>{ if(!item.visible || item.bottom>item.viewport+1) fail(`${contract.file} 固定底部控件超出视口：${item.selector} bottom=${item.bottom}/${item.viewport}`); });
    if (result.scrollWidth !== MOBILE_375.width) fail(`${contract.file} 375px 横向溢出：${result.scrollWidth}`);
  }
  if (!failures.length) {
    for (const contract of commercePages) {
      await navigatePage(cdp, contract.file, 'member', true);
      await cdp.screenshot(path.join(root, 'artifacts', 'screenshots', `figma-${contract.file.replace('.html','')}-member-375x812.png`));
    }
  }

  const productPages = [
    { file:'products.html', title:'我的产品', required:['在保产品 1','已过保 0','在保','演示：助听设备','保修至','待 IT 接口确认'], forbidden:['型号、序列号、保修和验配门店等未知字段'], selectors:['[data-product-tab="current"]','[data-product-card]','[data-product-field="warranty"]'] },
    { file:'product-detail.html', title:'产品详情', required:['演示：耳背式助听设备','设备绑定时间：2023-11-24','产品型号','序列号','保修截止','验配门店','服务状态','建议本月做一次清洁保养','联系验配门店'], forbidden:[], selectors:['[data-product-id="PRODUCT-DEMO-001"]','[data-product-field="model"]','[data-product-service-state]','a.cta[href="store-detail.html"]'], footerSelectors:['a.cta[href="store-detail.html"]','.tabbar'] },
  ];
  for (const contract of productPages) {
    await navigatePage(cdp, contract.file, 'member', true);
    const result=await cdp.evaluate(`(()=>{const visible=(node)=>{if(!node)return false;const r=node.getBoundingClientRect(),s=getComputedStyle(node);return !node.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0};return{text:document.body.innerText.replace(/\\s+/g,' ').trim(),title:document.querySelector('.app-header :is(h1,.ft,.ptitle,[data-shell-title])')?.innerText?.trim()||'',back:visible(document.querySelector('[data-back-control]')),selectors:${JSON.stringify(contract.selectors)}.map(s=>visible(document.querySelector(s))),footerBounds:${JSON.stringify(contract.footerSelectors||[])}.map(s=>{const n=document.querySelector(s),r=n?.getBoundingClientRect();return{s,visible:visible(n),bottom:r?.bottom||0,viewport:innerHeight}}),scrollWidth:document.scrollingElement.scrollWidth}})()`);
    if(result.title!==contract.title)fail(`${contract.file} 顶部标题应为“${contract.title}”，实际为“${result.title}”`);
    if(!result.back)fail(`${contract.file} 必须显示返回按钮`);
    for(const copy of contract.required)if(!result.text.includes(copy))fail(`${contract.file} 缺少 Figma 文案：${copy}`);
    for(const copy of contract.forbidden)if(result.text.includes(copy))fail(`${contract.file} 仍显示非 Figma 文案：${copy}`);
    contract.selectors.forEach((selector,index)=>{if(!result.selectors[index])fail(`${contract.file} 缺少可见结构：${selector}`)});
    result.footerBounds.forEach((item)=>{if(!item.visible||item.bottom>item.viewport+1)fail(`${contract.file} 固定底部控件超出视口：${item.s} bottom=${item.bottom}/${item.viewport}`)});
    if(result.scrollWidth!==MOBILE_375.width)fail(`${contract.file} 375px 横向溢出：${result.scrollWidth}`);
  }
  if(!failures.length){for(const contract of productPages){await navigatePage(cdp,contract.file,'member',true);await cdp.screenshot(path.join(root,'artifacts','screenshots',`figma-${contract.file.replace('.html','')}-member-375x812.png`));}}

  const referralPages=[
    {file:'r1.html',identity:'member',title:'推荐有礼',required:['邀亲友免费检查听力','金卡会员 · 奖励 ×1.5 倍','好友完成测听','+7,500','好友购机','最高+45,000','生成我的邀请海报','复制邀请码','活动规则'],selectors:['.hero','.give','[data-nav="r2.html"]'],absentSelectors:['[data-referral-progress-entry]']},
    {file:'r2.html',identity:'member',title:'邀请海报',required:['王阿姨 邀请您','免费做一次','专业听力检查','含报告解读 · 约 30 分钟','检查后购机再享 10,000 积分','AMP 8826','发给微信好友','生成朋友圈海报','保存到相册','好友扫码接受邀请后，将自动绑定推荐关系'],forbidden:['无需设备','专属邀请','发送演示海报'],selectors:['[data-referral-poster]','[data-share-channel="WECHAT_FRIEND"]','[data-share-channel="MOMENTS_POSTER"]','[data-share-channel="SAVE_POSTER"]'],absentSelectors:['[data-action="share"]']},
    {file:'r3.html',identity:'invitee',title:'',requiresBack:false,required:['amplifon','安湃声','王阿姨 邀请您','免费做一次','专业听力检查','免费听力检查','购机享 10,000 积分','手机号一键授权 · 接受邀请','李伯伯','上善若水','90 天保护期','先逛逛，稍后再接受'],forbidden:['继续本地听力测试'],selectors:['.topbar .logo','[data-invitee-landing]','[data-referral-verify]'],absentSelectors:['.topbar .bell','a[href*="hearing-test.html"]']},
    {file:'r4.html',identity:'member',title:'我的邀请进度',boundFixture:true,required:['3','已邀请','2','已绑定','1','已测听','已购机','李叔叔 · 已购机','+30,000','周阿姨 · 已测听','+7,500 明日到账','陈伯伯 · 已绑定','待测听'],forbidden:['60,000','累计推荐','我的好友','微信昵称：上善若水','历史演示','奖励规则（金卡 ×1.5）'],selectors:['[data-referral-progress]','[data-referral-record]','[data-referral-summary-card]','[data-referral-history-record]'],absentSelectors:['[data-referral-advance]','[data-referral-reward-rule]','.referral-demo-disclaimer','.history-demo-label','.referral-list-title','.gold-multiplier']},
  ];
  for(const contract of referralPages){
    await cdp.evaluate(`window.AmplifonDemoStore.reset()`);
    await navigatePage(cdp,contract.file,contract.identity,true);
    if(contract.boundFixture){await cdp.evaluate(`(()=>{const store=window.AmplifonDemoStore;for(const stage of ['SHARED','VIEWED','AUTHORIZED','BOUND'])store.advanceReferral(stage)})()`);await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage==='BOUND'&&document.body.innerText.includes('待测听')`,'Figma R4 BOUND fixture');}
    const result=await cdp.evaluate(`(()=>{const visible=(n)=>{if(!n)return false;const r=n.getBoundingClientRect(),s=getComputedStyle(n);return !n.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0};return{text:document.body.innerText.replace(/\\s+/g,' ').trim(),title:document.querySelector('.app-header :is(h1,.ft,.ptitle,[data-shell-title])')?.innerText?.trim()||'',back:visible(document.querySelector('[data-back-control]')),selectors:${JSON.stringify(contract.selectors)}.map(s=>visible(document.querySelector(s))),absentSelectors:${JSON.stringify(contract.absentSelectors||[])}.map(s=>document.querySelectorAll(s).length),stage:window.AmplifonDemoStore.getState().referral.currentStage,canonicalRecords:Array.from(document.querySelectorAll('[data-referral-record]')).filter(visible).length,backgroundRecords:Array.from(document.querySelectorAll('[data-referral-history-record]')).filter(visible).length,referralId:document.querySelector('[data-referral-record]')?.dataset.referralId||'',scrollWidth:document.scrollingElement.scrollWidth}})()`);
    if(result.title!==contract.title)fail(`${contract.file} 顶部标题应为“${contract.title}”，实际为“${result.title}”`);
    if(contract.requiresBack!==false&&!result.back)fail(`${contract.file} 必须显示返回按钮`);
    if(contract.requiresBack===false&&result.back)fail(`${contract.file} USER_REFERENCE 顶栏不应显示返回按钮`);
    for(const copy of contract.required)if(!result.text.includes(copy))fail(`${contract.file} 缺少 Figma 文案：${copy}`);
    for(const copy of contract.forbidden||[])if(result.text.includes(copy))fail(`${contract.file} 仍显示 post-BOUND 文案：${copy}`);
    contract.selectors.forEach((selector,index)=>{if(!result.selectors[index])fail(`${contract.file} 缺少可见结构：${selector}`)});
    (contract.absentSelectors||[]).forEach((selector,index)=>{if(result.absentSelectors[index]!==0)fail(`${contract.file} 不应存在结构：${selector}`)});
    if(contract.boundFixture&&(result.stage!=='BOUND'||result.canonicalRecords!==1||result.backgroundRecords!==2||result.referralId!=='REF-DEMO-001'))fail(`${contract.file} BOUND canonical record contract mismatch：${JSON.stringify({stage:result.stage,canonicalRecords:result.canonicalRecords,backgroundRecords:result.backgroundRecords,referralId:result.referralId})}`);
    if(result.scrollWidth!==MOBILE_375.width)fail(`${contract.file} 375px 横向溢出：${result.scrollWidth}`);
  }
  if(!failures.length){for(const contract of referralPages){await cdp.evaluate(`window.AmplifonDemoStore.reset()`);await navigatePage(cdp,contract.file,contract.identity,true);if(contract.boundFixture){await cdp.evaluate(`(()=>{const store=window.AmplifonDemoStore;for(const stage of ['SHARED','VIEWED','AUTHORIZED','BOUND'])store.advanceReferral(stage)})()`);await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage==='BOUND'&&document.body.innerText.includes('待测听')`,'Figma R4 BOUND capture fixture');}await cdp.screenshot(path.join(root,'artifacts','screenshots',`figma-${contract.file.replace('.html','')}-${contract.identity}-375x812.png`));}}
} finally {
  await cdp.close();
}

if (failures.length) {
  console.error(`FAIL Figma Section 1 fidelity: ${failures.length} violation(s)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('PASS Figma Section 1 fidelity across 19 mobile frames at 375×812/390×844');
