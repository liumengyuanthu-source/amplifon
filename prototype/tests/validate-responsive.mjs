import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DESKTOP_1440,
  MOBILE_390,
  MOBILE_430,
  launchBrowser,
} from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screenshots = path.join(root, 'artifacts', 'screenshots');
const mobilePages = [
  'home.html', 'service.html', 'code.html', 'benefits.html', 'me.html', 'points.html',
  'hearing-test.html', 'stores.html', 'store-detail.html', 'mall.html', 'mall-product.html',
  'mall-confirm.html', 'mall-address.html', 'products.html', 'product-detail.html',
  'r1.html', 'r2.html', 'r3.html', 'r4.html', 'appointment.html',
];
const pcPages = [
  'dashboard.html', 'dashboard_store.html', 'analytics.html', 'members.html', 'ambassadors.html',
  'rewards.html', 'rules.html', 'reports.html', 'exceptions.html', 'store-workbench.html',
];
const captures = [
  ['home.html', 'home'], ['me.html', 'me'], ['r1.html', 'r1'], ['r2.html', 'r2'],
  ['stores.html', 'stores'], ['store-detail.html', 'store-detail'],
  ['mall-confirm.html', 'mall-confirm'], ['dashboard.html', 'dashboard'],
];
const primaryContracts = {
  'home.html': '[data-nav="service.html"].btn-primary',
  'service.html': '[data-hearing-entry]',
  'points.html': '.mall-card a',
  'hearing-test.html': '[data-hearing-start].primary',
  'stores.html': '.store-actions .primary',
  'store-detail.html': '.actions button',
  'mall.html': 'a.item[href="mall-product.html"]',
  'mall-product.html': 'a.primary[href="mall-confirm.html"]',
  'mall-confirm.html': '[data-confirm]',
  'mall-address.html': 'a.button[href="mall-confirm.html"]',
  'product-detail.html': 'a.cta[href="store-detail.html"]',
  'r1.html': '.cta .btn-primary[data-nav="r2.html"]',
  'r2.html': '[data-share-channel="WECHAT_FRIEND"]',
  'r3.html': '[data-referral-verify]',
  'r4.html': '[data-referral-record]',
  'appointment.html': '[data-appointment-confirm]',
};
const failures = [];
const svgTextBaselines = new Map();

function check(condition, message) {
  if (!condition) failures.push(message);
}

function label(file, viewport, fontScale) {
  return `${file} @ ${viewport.width}x${viewport.height} font=${Math.round(fontScale * 100)}%`;
}

async function inspect(cdp, file, viewport, fontScale, kind) {
  await cdp.navigate(file, viewport, { fontScale });
  if (kind === 'mobile-native' || kind === 'mobile-stage') {
    const identity = ['points.html', 'mall-product.html', 'mall-confirm.html', 'mall-address.html', 'products.html', 'product-detail.html', 'r4.html'].includes(file) ? 'MEMBER' : 'GUEST';
    if (file === 'r4.html') {
      await cdp.evaluate(`(() => { const store = window.AmplifonDemoStore; store.reset(); store.setIdentity('MEMBER'); for (const stage of ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND']) store.advanceReferral(stage); })()`);
      await cdp.waitFor(`window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND' && document.body.innerText.includes('待测听')`, 'responsive R4 BOUND fixture');
    } else {
      await cdp.evaluate(`window.AmplifonDemoStore.setIdentity(${JSON.stringify(identity)})`);
    }
    await cdp.stabilize({ resetScroll: true });
  }
  const origin = await cdp.evaluate(`(() => {
    const scrolls = Array.from(document.querySelectorAll('.app-scroll'));
    const scroll = scrolls[0];
    return { count: scrolls.length, windowY: scrollY, scrollTop: scroll?.scrollTop, overflowY: scroll ? getComputedStyle(scroll).overflowY : '' };
  })()`);
  const originContext = label(file, viewport, fontScale);
  if (kind === 'mobile-native' || kind === 'mobile-stage') {
    check(origin.count === 1 && /auto|scroll/.test(origin.overflowY), `${originContext}: must start with exactly one scrolling app region (${origin.count}/${origin.overflowY})`);
    check(origin.windowY === 0 && origin.scrollTop === 0, `${originContext}: must start inspection at scroll origin (${origin.windowY}/${origin.scrollTop})`);
  } else {
    check(origin.windowY === 0, `${originContext}: PC capture must start at document origin (${origin.windowY})`);
  }
  const primarySelector = kind === 'mobile-native' || kind === 'mobile-stage' ? primaryContracts[file] : null;
  if (primarySelector) {
    await cdp.evaluate(`(() => {
      const candidates = Array.from(document.querySelectorAll(${JSON.stringify(primarySelector)}));
      const visible = (node) => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        const scroller = node.closest('.app-scroll');
        const clip = scroller?.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
          && rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth
          && (!clip || (rect.bottom > clip.top && rect.top < clip.bottom && rect.right > clip.left && rect.left < clip.right));
      };
      if (candidates.length && !candidates.some(visible)) candidates[0].scrollIntoView({ block: 'center', inline: 'center' });
    })()`);
    await cdp.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  }
  const result = await cdp.evaluate(`(() => {
    const rectOf = (node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
    };
    const clippedRectOf = (node) => {
      const raw = rectOf(node);
      let clipped = {
        left: Math.max(0, raw.left), top: Math.max(0, raw.top),
        right: Math.min(innerWidth, raw.right), bottom: Math.min(innerHeight, raw.bottom),
      };
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (/(auto|scroll|hidden|clip)/.test(style.overflow + style.overflowX + style.overflowY)) {
          const parentRect = rectOf(parent);
          clipped.left = Math.max(clipped.left, parentRect.left);
          clipped.top = Math.max(clipped.top, parentRect.top);
          clipped.right = Math.min(clipped.right, parentRect.right);
          clipped.bottom = Math.min(clipped.bottom, parentRect.bottom);
        }
      }
      clipped.width = Math.max(0, clipped.right - clipped.left);
      clipped.height = Math.max(0, clipped.bottom - clipped.top);
      return clipped;
    };
    const visible = (node) => {
      const rect = clippedRectOf(node);
      const style = getComputedStyle(node);
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0
        && rect.width > 0 && rect.height > 0;
    };
    const overlaps = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const fixedElements = Array.from(document.querySelectorAll('.app-header,.app-footer,.app-footer .tabbar,.app-footer .footer-bar,.app-footer .bottombar,.app-footer footer.footer,[data-support-button],.support-dialog:not([hidden]),.illus')).filter(visible);
    const fixedOverlaps = [];
    for (let i = 0; i < fixedElements.length; i += 1) {
      for (let j = i + 1; j < fixedElements.length; j += 1) {
        if (fixedElements[i].contains(fixedElements[j]) || fixedElements[j].contains(fixedElements[i])) continue;
        if ((fixedElements[i].matches('.app-header') && fixedElements[j].matches('[data-support-button]'))
          || (fixedElements[j].matches('.app-header') && fixedElements[i].matches('[data-support-button]'))) continue;
        const pair = [fixedElements[i], fixedElements[j]].map((node) => ({
          selector: node.matches('[data-support-button]') ? '[data-support-button]' : '.' + node.className.trim().split(/\\s+/).join('.'),
          rect: rectOf(node),
        }));
        if (overlaps(pair[0].rect, pair[1].rect)) fixedOverlaps.push(pair);
      }
    }
    const genericPrimarySelector = '.btn-primary,.primary,[data-confirm],.support-dialog__action.primary,.cta,.button';
    const primaryCtas = Array.from(document.querySelectorAll(genericPrimarySelector)).filter(visible).map((node) => ({
      text: node.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60),
      height: node.getBoundingClientRect().height,
    }));
    const focusedControlSelector = ${JSON.stringify(file === 'stores.html'
      ? '[data-city-option]'
      : file === 'products.html'
        ? '[data-product-tab]'
        : '')};
    const focusedControls = focusedControlSelector
      ? Array.from(document.querySelectorAll(focusedControlSelector)).filter(visible).map((node) => ({
          text: node.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60),
          height: node.getBoundingClientRect().height,
          visible: visible(node),
        }))
      : [];
    const contractedCtas = ${JSON.stringify(primarySelector)}
      ? Array.from(document.querySelectorAll(${JSON.stringify(primarySelector)})).filter(visible).map((node) => ({
          text: node.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60),
          height: node.getBoundingClientRect().height,
        }))
      : [];
    const fab = document.querySelector('[data-support-button]');
    const fabRect = fab && visible(fab) ? rectOf(fab) : null;
    const interactiveSelector = 'a,button,[role="button"],[data-nav],[data-action],[data-store-action],[data-personal-module],.btn-primary,.btn-ghost,.go,.more,.module,.item,.button,.cta';
    const appScroll = document.querySelector('.app-scroll');
    const interactive = Array.from(appScroll?.querySelectorAll(interactiveSelector) ?? []).filter(visible);
    const textRegions = Array.from(appScroll?.querySelectorAll('h1,h2,h3,h4,h5,h6,p,b,small,span') ?? [])
      .filter((node) => visible(node) && node.textContent.trim());
    const fabCandidates = Array.from(new Set([...interactive, ...textRegions]));
    const remainingScroll = appScroll ? Math.max(0, appScroll.scrollHeight - appScroll.clientHeight - appScroll.scrollTop) : 0;
    const canRecoverFabSpace = fabRect && remainingScroll >= fabRect.height + 16;
    const fabOverlaps = fabRect ? fabCandidates.filter((node) => overlaps(fabRect, clippedRectOf(node)) && !canRecoverFabSpace).map((node) => ({
      tag: node.tagName.toLowerCase(),
      text: node.textContent.trim().replace(/\\s+/g, ' ').slice(0, 60),
      rect: clippedRectOf(node),
    })) : [];
    const shell = document.querySelector('.app-shell');
    const shellRect = shell ? rectOf(shell) : null;
    const pcNav = document.querySelector('.ops-nav,.side');
    const pcMain = document.querySelector('.ops-main,.main');
    const pcNavRect = pcNav ? rectOf(pcNav) : null;
    const pcMainRect = pcMain ? rectOf(pcMain) : null;
    const svgText = document.querySelector('svg text,svg tspan');
    const typographyNodes = Array.from(document.querySelectorAll('.app-shell *'))
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return !(node instanceof SVGElement) && style.display !== 'none' && style.visibility !== 'hidden'
          && rect.width > 0 && rect.height > 0
          && Array.from(node.childNodes).some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
      })
      .map((node) => ({
        selector: node.matches('.module b') ? '.module b'
          : node.matches('.order-state') ? '.order-state'
          : node.matches('.tab span') ? '.tab span'
          : node.matches('.tabcode span') ? '.tabcode span'
          : node.matches('.legacy-poster__details,.legacy-poster__code,.legacy-binding-note,.poster-foot,.legacy-benefit p,.legacy-protection p') ? 'legacy-compact'
          : node.matches('p,li,.txt,.subtitle') ? 'core-copy'
          : node.tagName.toLowerCase(),
        text: node.textContent.trim().replace(/\s+/g, ' ').slice(0, 60),
        size: Number.parseFloat(getComputedStyle(node).fontSize),
      }));
    return {
      innerWidth,
      innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      documentClientWidth: document.documentElement.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      bodyKind: document.body.dataset.pageKind || null,
      fontScale: document.documentElement.dataset.testFontScale || '1',
      captureStable: document.documentElement.dataset.captureStable === 'true'
        && Number.parseFloat(getComputedStyle(document.documentElement).opacity) >= .999,
      shell: shellRect,
      shellStage: Boolean(shell?.classList.contains('is-desktop-stage')),
      pcLayout: pcNav && pcMain ? {
        bodyDisplay: getComputedStyle(document.body).display,
        nav: pcNavRect,
        main: pcMainRect,
        navLinks: pcNav.querySelectorAll('a,.ni').length,
      } : null,
      svgTextFontSize: svgText ? Number.parseFloat(getComputedStyle(svgText).fontSize) : null,
      typography: {
        moduleTitles: typographyNodes.filter((entry) => entry.selector === '.module b'),
        coreCopy: typographyNodes.filter((entry) => entry.selector === 'core-copy'),
        compactLabels: typographyNodes.filter((entry) => ['.order-state', '.tab span', '.tabcode span', 'legacy-compact'].includes(entry.selector)),
        essentialUnder12: typographyNodes.filter((entry) => entry.size < 12),
      },
      primaryCtas,
      focusedControls,
      contractedCtas,
      fixedOverlaps,
      fabCandidateCount: fabCandidates.length,
      fabOverlaps,
      r4Surface: ${JSON.stringify(file === 'r4.html')} ? {
        stage: window.AmplifonDemoStore.getState().referral.currentStage,
        text: document.querySelector('[data-referral-record]')?.innerText.replace(/\\s+/g, ' ') || '',
        canonicalRecords: Array.from(document.querySelectorAll('[data-referral-record]')).filter(visible).length,
        backgroundRecords: document.querySelectorAll('[data-referral-history-record][data-demo-record="history"]').length,
        referralId: document.querySelector('[data-referral-record]')?.dataset.referralId || '',
        advanceControls: document.querySelectorAll('[data-referral-advance]').length,
      } : null,
    };
  })()`);

  const context = label(file, viewport, fontScale);
  check(result.innerWidth === viewport.width && result.innerHeight === viewport.height,
    `${context}: viewport mismatch ${result.innerWidth}x${result.innerHeight}`);
  if (kind === 'pc') {
    check(result.documentClientWidth <= result.innerWidth && result.scrollWidth <= result.documentClientWidth,
      `${context}: PC document horizontal overflow ${result.scrollWidth}/${result.documentClientWidth}/${result.innerWidth}`);
  } else {
    check(result.scrollWidth === result.innerWidth,
      `${context}: document horizontal overflow ${result.scrollWidth}/${result.innerWidth}`);
  }
  check(result.bodyScrollWidth <= result.innerWidth,
    `${context}: body horizontal overflow ${result.bodyScrollWidth}/${result.innerWidth}`);
  check(result.fixedOverlaps.length === 0,
    `${context}: fixed controls overlap ${JSON.stringify(result.fixedOverlaps)}`);
  check(result.captureStable, `${context}: page was inspected before deterministic capture stability`);
  for (const cta of result.primaryCtas) {
    check(cta.height >= 44, `${context}: visible primary CTA below 44px (${cta.height.toFixed(1)}px, ${cta.text})`);
  }
  if (file === 'stores.html' || file === 'products.html') {
    const controlLabel = file === 'stores.html' ? 'city-switch' : 'product-tab';
    const expectedVisibleControls = file === 'stores.html' ? 1 : 2;
    check(result.focusedControls.length === expectedVisibleControls,
      `${context}: expected ${expectedVisibleControls} visible ${controlLabel} control(s), got ${JSON.stringify(result.focusedControls)}`);
    for (const control of result.focusedControls) {
      check(control.visible, `${context}: focused ${controlLabel} control is not visible (${control.text})`);
      check(control.height >= 44,
        `${context}: focused ${controlLabel} control below 44px (${control.height.toFixed(1)}px, ${control.text})`);
    }
  }

  if (kind === 'mobile-native') {
    check(Boolean(result.shell), `${context}: missing mobile app shell`);
    check(result.shellStage === false, `${context}: mobile viewport must use native mode`);
    check(Math.abs(result.shell.width - viewport.width) <= 1 && Math.abs(result.shell.height - viewport.height) <= 1,
      `${context}: native shell mismatch ${JSON.stringify(result.shell)}`);
    check(result.fabCandidateCount > 0, `${context}: FAB overlap gate has no visible interactive/text candidates`);
    check(result.fabOverlaps.length === 0, `${context}: 400 FAB obscures visible content ${JSON.stringify(result.fabOverlaps)}`);
    if (viewport.width === 390 && fontScale === 1) {
      check(result.typography.moduleTitles.every((entry) => entry.size >= 14),
        `${context}: module title below 14px ${JSON.stringify(result.typography.moduleTitles.filter((entry) => entry.size < 14))}`);
      check(result.typography.coreCopy.every((entry) => entry.size >= 14),
        `${context}: core copy below 14px ${JSON.stringify(result.typography.coreCopy.filter((entry) => entry.size < 14))}`);
      check(result.typography.compactLabels.every((entry) => entry.size >= 12),
        `${context}: compact/order/Tab label below 12px ${JSON.stringify(result.typography.compactLabels.filter((entry) => entry.size < 12))}`);
      check(result.typography.essentialUnder12.length === 0,
        `${context}: rendered essential copy remains below 12px ${JSON.stringify(result.typography.essentialUnder12)}`);
    }
  } else if (kind === 'mobile-stage') {
    check(result.shellStage === true, `${context}: desktop mobile page must use desktop stage`);
    check(Math.abs(result.shell?.width - 390) <= 1 && Math.abs(result.shell?.height - 844) <= 1,
      `${context}: desktop mobile stage must be 390x844, got ${JSON.stringify(result.shell)}`);
    check(result.fabCandidateCount > 0, `${context}: staged FAB overlap gate has no visible interactive/text candidates`);
    check(result.fabOverlaps.length === 0, `${context}: staged 400 FAB obscures visible content ${JSON.stringify(result.fabOverlaps)}`);
  } else {
    check(result.bodyKind === 'pc', `${context}: PC page lost data-page-kind=pc`);
    check(!result.shell, `${context}: PC dashboard must not acquire mobile shell`);
    check(Boolean(result.pcLayout), `${context}: PC page must expose visible nav and main regions`);
    check(['grid', 'flex'].includes(result.pcLayout?.bodyDisplay), `${context}: PC body must use desktop grid/flex, got ${result.pcLayout?.bodyDisplay}`);
    check(result.pcLayout?.nav.width >= 180 && result.pcLayout?.nav.width <= 260, `${context}: PC nav width out of desktop range ${JSON.stringify(result.pcLayout?.nav)}`);
    check(result.pcLayout?.main.width >= 900, `${context}: PC main collapsed ${JSON.stringify(result.pcLayout?.main)}`);
    check(result.pcLayout?.nav.right <= result.pcLayout?.main.left + 2, `${context}: PC nav/main are not side-by-side ${JSON.stringify(result.pcLayout)}`);
    check(result.pcLayout?.navLinks >= 4, `${context}: PC navigation is not populated (${result.pcLayout?.navLinks ?? 0} entries)`);
  }
  if (primarySelector) {
    check(result.contractedCtas.length >= 1, `${context}: primary contract ${primarySelector} has no visible candidate`);
    for (const cta of result.contractedCtas) check(cta.height >= 44, `${context}: contracted CTA below 44px (${cta.height.toFixed(1)}px, ${cta.text})`);
  }
  if (file === 'r4.html') {
    check(result.r4Surface?.stage === 'BOUND', `${context}: R4 fixture must remain BOUND (${JSON.stringify(result.r4Surface)})`);
    check(result.r4Surface?.canonicalRecords === 1 && result.r4Surface?.referralId === 'REF-DEMO-001', `${context}: R4 must expose exactly one canonical REF-DEMO-001 record (${JSON.stringify(result.r4Surface)})`);
    check(result.r4Surface?.backgroundRecords === 2, `${context}: R4 history-demo records must remain explicitly labelled and excluded from canonical state (${JSON.stringify(result.r4Surface)})`);
    check(/李伯伯.*已绑定/.test(result.r4Surface?.text || '') && /微信昵称：上善若水/.test(result.r4Surface?.text || '') && /待测听/.test(result.r4Surface?.text || ''), `${context}: R4 must render the canonical BOUND copy (${JSON.stringify(result.r4Surface?.text)})`);
    check(!/已到店|已测听|已购机|奖励已发放/.test(result.r4Surface?.text || ''), `${context}: R4 must not render post-BOUND outcomes (${JSON.stringify(result.r4Surface?.text)})`);
    check(result.r4Surface?.advanceControls === 0, `${context}: R4 must expose no member-side advance control (${JSON.stringify(result.r4Surface)})`);
  }
  if (file === 'dashboard.html' && kind === 'pc') {
    if (fontScale === 1) svgTextBaselines.set(file, result.svgTextFontSize);
    else {
      const baseline = svgTextBaselines.get(file);
      const ratio = result.svgTextFontSize / baseline;
      check(Number.isFinite(ratio) && Math.abs(ratio - 1.25) <= 0.03,
        `${context}: dashboard SVG text font ratio must be ~1.25, got ${ratio} (${baseline} -> ${result.svgTextFontSize})`);
    }
  }
}

await mkdir(screenshots, { recursive: true });
const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  for (const fontScale of [1, 1.25]) {
    for (const file of mobilePages) {
      await inspect(cdp, file, MOBILE_390, fontScale, 'mobile-native');
      await inspect(cdp, file, MOBILE_430, fontScale, 'mobile-native');
      await inspect(cdp, file, DESKTOP_1440, fontScale, 'mobile-stage');
    }
    for (const file of pcPages) await inspect(cdp, file, DESKTOP_1440, fontScale, 'pc');
  }

  for (const [file, name] of captures) {
    const viewport = name === 'dashboard' ? DESKTOP_1440 : MOBILE_390;
    for (const fontScale of [1, 1.25]) {
      await cdp.navigate(file, viewport, { fontScale });
      const suffix = fontScale === 1 ? 'default' : 'font-125';
      await cdp.screenshot(path.join(screenshots, `${name}-${viewport.width}x${viewport.height}-${suffix}.png`));
    }
  }
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Responsive runtime violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS responsive: 20 mobile pages at 390x844, 430x932, and desktop 390x844 stage');
console.log('PASS responsive: 10 PC pages retain desktop layout at 1440x900');
console.log('PASS responsive: default computed typography floors (core/module >=14px, compact/order/Tab >=12px, essential under-12 audit 0)');
console.log('PASS responsive: default and 125% font geometry; viewport overflow 0; fixed overlap 0; visible primary CTA >=44px');
console.log('PASS focused city-switch and product-tab controls each render at >=44px');
console.log(`PASS screenshots ${captures.length * 2} written to prototype/artifacts/screenshots`);
