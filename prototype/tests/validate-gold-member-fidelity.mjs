import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viewport = { width: 390, height: 844, mobile: true };
const failures = [];
const screenshotDirectory = path.join(root, 'artifacts', 'screenshots');

function fail(message) {
  failures.push(message);
}

function pageUrl(file) {
  const url = new URL(pathToFileURL(path.join(root, 'screens', file)).href);
  url.searchParams.set('identity', 'member');
  return url.href;
}

async function navigate(cdp, file) {
  await cdp.send('Page.navigate', { url: pageUrl(file) });
  await cdp.waitFor(
    `document.body?.dataset.identityMode === 'member' && document.documentElement.dataset.shellReady === 'true'`,
    `${file} gold member fixture`,
  );
}

const cdp = await launchBrowser(root);
try {
  await mkdir(screenshotDirectory, { recursive: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    screenWidth: viewport.width,
    screenHeight: viewport.height,
    deviceScaleFactor: 1,
    mobile: true,
  });

  await navigate(cdp, 'benefits.html');
  const benefits = await cdp.evaluate(`(() => {
    const visible = (node) => {
      if (!node) return false;
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden'
        && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
    };
    const text = document.body.innerText.replace(/\s+/g, ' ').trim();
    const loyalty = document.querySelector('[data-loyalty-summary]');
    const loyaltyStyle = getComputedStyle(loyalty);
    const items = Array.from(document.querySelectorAll('[data-benefit-grid] .benefit-item'));
    const actions = Array.from(document.querySelectorAll('[data-benefit-grid] .benefit-item a, [data-benefit-grid] .benefit-item button'));
    const activeTab = document.querySelector('.app-footer [aria-current="page"] [data-tab-label]')?.textContent?.trim() || '';
    return {
      text,
      points: document.querySelector('[data-demo-balance]')?.textContent?.trim() || '',
      loyaltyBackground: loyaltyStyle.backgroundImage || loyaltyStyle.backgroundColor,
      itemCount: items.filter(visible).length,
      actions: actions.map((node) => ({ text: node.textContent.trim(), visible: visible(node), height: node.getBoundingClientRect().height })),
      activeTab,
      oldTierVisible: text.includes('玲珑会员') || text.includes('有效期至 2025.12.31'),
      scrollWidth: document.scrollingElement.scrollWidth,
    };
  })()`);
  for (const copy of ['金卡会员', '有效期至 2026.12.31', '滚动 12 个月定级积分', '定级积分 43,000', '距白金卡还差 57,000 分', '免费清洁保养', '检测评估礼', '满减券', '金卡会员 · 奖励 ×1.5 倍', '积分商城']) {
    if (!benefits.text.includes(copy)) fail(`benefits.html 缺少金卡参考文案：${copy}`);
  }
  if (benefits.oldTierVisible) fail('benefits.html 仍显示旧玲珑会员或旧有效期');
  if (benefits.points !== '2,680') fail(`benefits.html 积分应动态显示 2,680，实际 ${benefits.points}`);
  if (!/rgb\((?:3[0-9]|4[0-9]),/.test(benefits.loyaltyBackground)) fail(`benefits.html 会员卡不是深棕金卡色：${benefits.loyaltyBackground}`);
  if (benefits.itemCount !== 3) fail(`benefits.html 应显示 3 项可用权益，实际 ${benefits.itemCount}`);
  if (benefits.actions.length !== 0) fail(`benefits.html 三项会员权益本轮只做展示，不应显示操作按钮，实际 ${JSON.stringify(benefits.actions)}`);
  if (benefits.text.includes('金卡权益')) fail('benefits.html 三项会员权益不应重复显示“金卡权益”');
  if (benefits.text.includes('去使用')) fail('benefits.html 三项会员权益不应显示“去使用”');
  if (benefits.activeTab !== '权益') fail(`benefits.html 底部应高亮权益，实际 ${benefits.activeTab || '缺失'}`);
  if (benefits.scrollWidth !== viewport.width) fail(`benefits.html 横向溢出：${benefits.scrollWidth}`);
  await cdp.screenshot(path.join(screenshotDirectory, 'gold-benefits-390x844.png'));

  await navigate(cdp, 'me.html');
  const me = await cdp.evaluate(`(() => {
    const visible = (node) => {
      if (!node) return false;
      const rect = node.getBoundingClientRect(); const style = getComputedStyle(node);
      return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden'
        && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
    };
    const text = document.body.innerText.replace(/\s+/g, ' ').trim();
    const member = document.querySelector('[data-me-summary]');
    const serviceItems = Array.from(document.querySelectorAll('[data-me-services] [data-personal-module]'));
    const orderStates = Array.from(document.querySelectorAll('[data-me-orders] .order-state'));
    const referral = document.querySelector('[data-referral-progress-entry]');
    const latest = document.querySelector('[data-latest-redemption]');
    const avatar = document.querySelector('[data-member-avatar]');
    const nicknameNode = document.querySelector('[data-wechat-nickname]');
    const tierNode = document.querySelector('[data-tier-label]');
    const textLineCount = (node) => {
      if (!node || !node.firstChild) return 0;
      const range = document.createRange();
      range.selectNodeContents(node);
      return Array.from(range.getClientRects()).filter((rect) => rect.width > 0 && rect.height > 0).length;
    };
    const activeTab = document.querySelector('.app-footer [aria-current="page"] [data-tab-label]')?.textContent?.trim() || '';
    return {
      text,
      nickname: nicknameNode?.textContent?.trim() || '',
      nicknameLineCount: textLineCount(nicknameNode),
      tierLabel: tierNode?.textContent?.trim() || '',
      tierLineCount: textLineCount(tierNode),
      points: document.querySelector('[data-me-summary] [data-demo-balance]')?.textContent?.trim() || '',
      memberBackground: getComputedStyle(member).backgroundImage || getComputedStyle(member).backgroundColor,
      orderCount: orderStates.filter(visible).length,
      serviceCount: serviceItems.filter(visible).length,
      referralExists: Boolean(referral),
      latestExists: Boolean(latest),
      avatarLoaded: Boolean(avatar?.complete && avatar.naturalWidth >= 256 && avatar.naturalHeight >= 256),
      activeTab,
      leaksCrmName: text.includes('王秀兰'),
      scrollWidth: document.scrollingElement.scrollWidth,
    };
  })()`);
  for (const copy of ['爱听戏的王阿姨', '138****5678', '金卡', '我的积分', '可用权益', '我的订单', '待确认', '待发货', '待收货', '已完成', '售后', '我的推荐', '寻找门店', '听力测试', '延保服务', '会员权益', '客服中心']) {
    if (!me.text.includes(copy)) fail(`me.html 缺少参考文案：${copy}`);
  }
  if (me.nickname !== '爱听戏的王阿姨') fail(`me.html 应读取微信昵称，实际 ${me.nickname}`);
  if (me.nicknameLineCount !== 1) fail(`me.html 微信昵称必须保持单行，实际 ${me.nicknameLineCount} 行`);
  if (me.tierLabel !== '金卡') fail(`me.html 会员徽章应缩写为“金卡”，实际 ${me.tierLabel}`);
  if (me.tierLineCount !== 1) fail(`me.html 会员徽章必须保持单行，实际 ${me.tierLineCount} 行`);
  if (me.leaksCrmName) fail('me.html 不应暴露 CRM 姓名王秀兰');
  if (me.points !== '2,680') fail(`me.html 积分应动态显示 2,680，实际 ${me.points}`);
  if (!/rgb\((?:3[0-9]|4[0-9]),/.test(me.memberBackground)) fail(`me.html 会员卡不是深棕金卡色：${me.memberBackground}`);
  if (me.orderCount !== 5) fail(`me.html 应显示 5 个订单状态，实际 ${me.orderCount}`);
  if (me.serviceCount !== 6) fail(`me.html 首屏服务区应显示 6 个入口，实际 ${me.serviceCount}`);
  if (!me.referralExists || !me.latestExists) fail('me.html 必须在首屏下方保留推荐进度和最近兑换记录契约');
  if (!me.avatarLoaded) fail('me.html 应加载至少 256×256 的独立王阿姨头像资产');
  if (me.activeTab !== '我的') fail(`me.html 底部应高亮我的，实际 ${me.activeTab || '缺失'}`);
  if (me.scrollWidth !== viewport.width) fail(`me.html 横向溢出：${me.scrollWidth}`);
  await cdp.screenshot(path.join(screenshotDirectory, 'gold-me-390x844.png'));
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `gold member fidelity violations:\n${failures.join('\n')}`);
console.log('PASS benefits renders the gold membership reference with dynamic points');
console.log('PASS me renders Wang Auntie gold identity without leaking CRM name');
console.log('PASS me keeps referral and redemption contracts below the reference-first surface');
