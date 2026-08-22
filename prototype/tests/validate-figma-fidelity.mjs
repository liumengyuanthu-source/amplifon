import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOBILE_375 = { width: 375, height: 812, mobile: true };
const failures = [];

function fail(message) {
  failures.push(message);
}

function homeUrl() {
  const url = new URL(pathToFileURL(path.join(root, 'screens', 'home.html')).href);
  url.searchParams.set('identity', 'member');
  return url.href;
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
  const loaded = cdp.send('Page.navigate', { url: homeUrl() });
  await loaded;
  await cdp.waitFor(
    "document.body?.dataset.identityMode === 'member' && document.documentElement.dataset.shellReady === 'true'",
    'member homepage and shared shell ready',
  );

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
} finally {
  await cdp.close();
}

if (failures.length) {
  console.error(`FAIL Figma Section 1 fidelity: ${failures.length} violation(s)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('PASS Figma Section 1 homepage fidelity at 375×812');
