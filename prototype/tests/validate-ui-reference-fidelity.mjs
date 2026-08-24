import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const viewport = { width: 375, height: 847, mobile: true };
const captureRoot = '/private/tmp/amplifon-ui-reference-review';
mkdirSync(captureRoot, { recursive: true });

async function visible(cdp, selector) {
  return cdp.evaluate(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    if (!node || node.hidden) return false;
    const style = getComputedStyle(node); const rect = node.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
  })()`);
}

async function navigate(cdp, file) {
  await cdp.navigate(file, viewport);
  await cdp.waitFor(`Boolean(window.AmplifonDemoStore) && document.documentElement.dataset.shellReady === 'true'`, `${file} shell`);
  await cdp.evaluate(`window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER')`);
  await cdp.waitFor(`window.AmplifonDemoStore.getState().identity.mode === 'MEMBER'`, `${file} member fixture`);
  await cdp.stabilize({ resetScroll: true });
}

const cdp = await launchBrowser(root);
try {
  await navigate(cdp, 'r1.html');
  const referral = await cdp.evaluate(`(() => {
    const box = (selector) => { const rect = document.querySelector(selector)?.getBoundingClientRect(); return rect && { x:rect.x, y:rect.y, width:rect.width, height:rect.height }; };
    return {
      hero: box('.hero'), reward: box('.give'), primary: box('[data-nav="r2.html"]'),
      visibleProgress: Array.from(document.querySelectorAll('[data-referral-progress-entry]')).some((node) => {
        const style = getComputedStyle(node); const rect = node.getBoundingClientRect();
        return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      }),
      primaryText: document.querySelector('[data-nav="r2.html"]')?.innerText.replace(/\s+/g, ' ').trim() || '',
      pageText: document.body.innerText.replace(/\s+/g, ' ').trim(),
    };
  })()`);
  await cdp.screenshot(path.join(captureRoot, 'r1-375x847.png'));
  check(!referral.visibleProgress, `R1 reference composition must not add a progress card below the poster action (got ${JSON.stringify(referral)})`);
  check(referral.primaryText === '生成我的邀请海报', `R1 primary CTA copy drifted: ${referral.primaryText}`);
  check(!referral.pageText.includes('按机型分档'), `R1 must remove the parenthetical purchase-tier copy (got ${referral.pageText})`);
  check(referral.hero && Math.abs(referral.hero.x - 20) <= 1 && Math.abs(referral.hero.width - 335) <= 2 && referral.hero.height >= 138 && referral.hero.height <= 146,
    `R1 hero must match the normalized 375px reference geometry (got ${JSON.stringify(referral.hero)})`);
  check(referral.reward && Math.abs(referral.reward.x - 20) <= 1 && Math.abs(referral.reward.width - 335) <= 2 && referral.reward.height >= 258 && referral.reward.height <= 272,
    `R1 reward panel must match the normalized reference density (got ${JSON.stringify(referral.reward)})`);

  await navigate(cdp, 'benefits.html');
  const benefits = await cdp.evaluate(`(() => ({
    cards: document.querySelectorAll('[data-benefit-grid] .benefit-item').length,
    actions: Array.from(document.querySelectorAll('[data-benefit-grid] .benefit-item a')).map((node) => node.innerText.trim()),
    text: document.querySelector('[data-benefit-grid]')?.innerText.replace(/\s+/g, ' ').trim() || '',
    cardHeights: Array.from(document.querySelectorAll('[data-benefit-grid] .benefit-item')).map((node) => node.getBoundingClientRect().height),
  }))()`);
  await cdp.screenshot(path.join(captureRoot, 'benefits-375x847.png'));
  check(benefits.cards === 3, `Benefits reference requires three entitlement cards (got ${benefits.cards})`);
  check(benefits.actions.length === 0, `Benefits cards must be display-only with no added actions (got ${JSON.stringify(benefits.actions)})`);
  check(!benefits.text.includes('金卡权益') && !benefits.text.includes('去使用'), `Benefits cards must show only the benefit names (got ${benefits.text})`);
  check(benefits.cardHeights.every((height) => height >= 104 && height <= 122), `Benefits cards must preserve the compact display-only density (got ${JSON.stringify(benefits.cardHeights)})`);

  await navigate(cdp, 'r4.html');
  await cdp.waitFor(`document.querySelectorAll('[data-referral-record],[data-referral-history-record]').length === 3`, 'R4 three-card render');
  const progress = await cdp.evaluate(`(() => ({
    cards: document.querySelectorAll('[data-referral-record],[data-referral-history-record]').length,
    records: Array.from(document.querySelectorAll('[data-referral-record],[data-referral-history-record]')).map((node) => node.innerText.replace(/\s+/g, ' ').trim()),
    summary: document.querySelector('[data-referral-summary-card]')?.innerText.replace(/\s+/g, ' ').trim() || '',
    extraSections: document.querySelectorAll('[data-referral-reward-rule],.referral-demo-disclaimer,.history-demo-label,.referral-list-title,.gold-multiplier').length,
    title: document.body.dataset.pageTitle || '',
    cardHeights: Array.from(document.querySelectorAll('[data-referral-record],[data-referral-history-record]')).map((node) => node.getBoundingClientRect().height),
    doneColors: Array.from(document.querySelectorAll('.referral-stage-list li.is-done')).map((node) => getComputedStyle(node).color),
    currentColor: getComputedStyle(document.querySelector('.referral-stage-list li.is-current')).color,
    avatarBackgrounds: Array.from(document.querySelectorAll('.referral-record-head i')).map((node) => getComputedStyle(node).backgroundColor),
    avatarColors: Array.from(document.querySelectorAll('.referral-record-head i')).map((node) => getComputedStyle(node).color),
  }))()`);
  await cdp.screenshot(path.join(captureRoot, 'r4-375x847.png'));
  check(progress.cards === 3, `R4 reference treatment requires exactly three cards (got ${progress.cards})`);
  check(progress.title === '我的邀请进度', `R4 title must match the selected reference (got ${progress.title})`);
  check(progress.summary.includes('3') && progress.summary.includes('已邀请') && progress.summary.includes('2') && progress.summary.includes('已绑定') && progress.summary.includes('1') && progress.summary.includes('已测听') && progress.summary.includes('已购机'), `R4 four-metric summary must match the selected reference (got ${progress.summary})`);
  check(progress.records[0]?.includes('李叔叔 · 已购机') && progress.records[0]?.includes('+30,000'), `R4 first card drifted (got ${progress.records[0]})`);
  check(progress.records[1]?.includes('周阿姨 · 已测听') && progress.records[1]?.includes('+7,500 明日到账'), `R4 second card drifted (got ${progress.records[1]})`);
  check(progress.records[2]?.includes('陈伯伯 · 已绑定') && progress.records[2]?.includes('待测听'), `R4 third card drifted (got ${progress.records[2]})`);
  check(progress.extraSections === 0, `R4 must not add non-reference sections or attachment notes (got ${progress.extraSections})`);
  check(progress.cardHeights.every((height) => height >= 124 && height <= 142), `R4 cards must match the compact reference density (got ${JSON.stringify(progress.cardHeights)})`);
  check(progress.doneColors.every((color) => color === 'rgb(39, 130, 90)'), `R4 completed stages must use the reference green (got ${JSON.stringify(progress.doneColors)})`);
  check(progress.currentColor === 'rgb(197, 22, 50)', `R4 current stage must use Amplifon red (got ${progress.currentColor})`);
  check(progress.avatarBackgrounds.every((color) => color === 'rgb(255, 240, 242)') && progress.avatarColors.every((color) => color === 'rgb(197, 22, 50)'), `R4 avatars must use the pale-pink/red reference treatment (got ${JSON.stringify({backgrounds:progress.avatarBackgrounds,colors:progress.avatarColors})})`);
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `UI reference fidelity violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS R1, R4, and gold benefits match the selected mobile references');
