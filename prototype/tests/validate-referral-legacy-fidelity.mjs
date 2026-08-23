import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MOBILE_390, MOBILE_430, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screenshots = path.join(root, 'artifacts', 'screenshots');
const failures = [];
const scenarios = [
  ['r2.html?identity=member', 'r2', ['[data-referral-poster]', '[data-share-channel="WECHAT_FRIEND"]']],
  ['r3.html?invitee=1', 'r3', ['[data-invitee-landing]', '[data-referral-verify]']],
  ['r4.html?identity=member', 'r4', ['[data-referral-progress]', '[data-referral-record]']],
  ['appointment.html?flow=referral&store=STORE-XUHUI-001&invitee=LEAD-DEMO-001', 'appointment', ['[data-appointment-entry]', '[data-appointment-confirm]']],
];

const check = (condition, message) => { if (!condition) failures.push(message); };
const label = (name, viewport, scale, position) => `${name} @ ${viewport.width}x${viewport.height} font=${scale * 100}% ${position}`;

async function navigate(cdp, route, viewport, fontScale = 1) {
  const [file, query = ''] = route.split('?');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    screenWidth: viewport.width,
    screenHeight: viewport.height,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp.send('Page.navigate', { url: `${pathToFileURL(path.join(root, 'screens', file)).href}${query ? `?${query}` : ''}` });
  await cdp.waitFor("document.readyState === 'complete'", `${route} load`);
  await cdp.stabilize({ resetScroll: true });
  if (fontScale !== 1) {
    await cdp.evaluate(`(() => {
      document.documentElement.dataset.testFontScale = ${JSON.stringify(String(fontScale))};
      const nodes = Array.from(document.querySelectorAll('body,body *'))
        .filter((node) => node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE'
          && (!(node instanceof SVGElement) || node.matches('text,tspan')))
        .map((node) => ({ node, size: Number.parseFloat(getComputedStyle(node).fontSize) }));
      for (const { node, size } of nodes) if (Number.isFinite(size) && size > 0) {
        node.style.setProperty('font-size', (size * ${fontScale}) + 'px', 'important');
      }
    })()`);
    await cdp.stabilize({ resetScroll: true });
  }
}

async function setBoundMemberFixture(cdp) {
  await cdp.evaluate(`(() => {
    const store = window.AmplifonDemoStore;
    store.reset();
    store.setIdentity('MEMBER');
    for (const stage of ['SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND']) store.advanceReferral(stage);
  })()`);
  await cdp.waitFor(
    "window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND' && !!document.querySelector('[data-referral-record]')",
    'R4 BOUND referral record',
  );
  await cdp.stabilize({ resetScroll: true });
}

async function inspectPosition(cdp, route, name, selectors, viewport, fontScale, position) {
  const snapshot = await cdp.evaluate(`(() => {
    const box = (node) => {
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return { left:rect.left, top:rect.top, right:rect.right, bottom:rect.bottom, width:rect.width, height:rect.height };
    };
    const clipped = (node) => {
      const raw = box(node);
      if (!raw) return null;
      const rect = {
        left:Math.max(0,raw.left), top:Math.max(0,raw.top),
        right:Math.min(innerWidth,raw.right), bottom:Math.min(innerHeight,raw.bottom),
      };
      for (let parent=node.parentElement; parent; parent=parent.parentElement) {
        const style=getComputedStyle(parent);
        if (/(auto|scroll|hidden|clip)/.test(style.overflow + style.overflowX + style.overflowY)) {
          const parentRect=box(parent);
          rect.left=Math.max(rect.left,parentRect.left); rect.top=Math.max(rect.top,parentRect.top);
          rect.right=Math.min(rect.right,parentRect.right); rect.bottom=Math.min(rect.bottom,parentRect.bottom);
        }
      }
      return { ...rect, width:Math.max(0,rect.right-rect.left), height:Math.max(0,rect.bottom-rect.top) };
    };
    const visible = (node) => {
      if (!node || node.hidden) return false;
      const style = getComputedStyle(node); const rect = clipped(node);
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0
        && rect.width > 0 && rect.height > 0;
    };
    const overlap = (a, b) => a && b && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const scroll = document.querySelector('.app-scroll');
    if (${JSON.stringify(position)} === 'end' && scroll) scroll.scrollTop = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    const header = document.querySelector('.app-header');
    const footer = document.querySelector('.app-footer');
    const support = document.querySelector('[data-support-button]');
    const back = document.querySelector('[data-back-control]');
    const fixedControls = Array.from(new Set([back, support, ...document.querySelectorAll('.app-footer a,.app-footer button')])).filter(visible);
    const fixedControlOverlaps = [];
    for (let index = 0; index < fixedControls.length; index += 1) for (let next = index + 1; next < fixedControls.length; next += 1) {
      if (overlap(box(fixedControls[index]), box(fixedControls[next]))) fixedControlOverlaps.push([
        fixedControls[index].getAttribute('aria-label') || fixedControls[index].textContent.trim(),
        fixedControls[next].getAttribute('aria-label') || fixedControls[next].textContent.trim(),
      ]);
    }
    const contentSelector = 'a,button,input,label,h1,h2,h3,p,b,strong,small,img';
    const contentCandidates = Array.from(scroll?.querySelectorAll(contentSelector) ?? []).filter((node) => {
      if (!visible(node)) return false;
      if (node.matches('img,input,a,button,label')) return true;
      return Array.from(node.childNodes).some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    });
    const persistentRegions = [
      ['header',header], ['footer',footer], ['support',support],
    ].filter(([,node]) => visible(node));
    const intentionalOverlayExclusions = [
      { persistent:'support', selector:'.appointment-hero', reason:'appointment 400 may occupy the safe hero-photo corner' },
    ];
    const fixedContentOverlaps = [];
    const appliedOverlayExclusions = [];
    for (const [persistentName,persistentNode] of persistentRegions) for (const node of contentCandidates) {
      if (!overlap(box(persistentNode),clipped(node))) continue;
      const exclusion=intentionalOverlayExclusions.find((item) => item.persistent === persistentName && node.matches(item.selector));
      if (exclusion) { appliedOverlayExclusions.push(exclusion); continue; }
      fixedContentOverlaps.push({
        persistent:persistentName,
        selector:node.matches('[data-appointment-confirm]') ? '[data-appointment-confirm]'
          : node.matches('[data-referral-verify]') ? '[data-referral-verify]'
          : node.matches('[data-share-channel]') ? '[data-share-channel]'
          : node.tagName.toLowerCase() + (node.className ? '.' + String(node.className).trim().split(/\s+/).join('.') : ''),
        text:node.getAttribute('aria-label') || node.textContent.trim().replace(/\s+/g,' ').slice(0,60),
        persistentRect:box(persistentNode), contentRect:clipped(node),
      });
    }
    const majorControls = Array.from(document.querySelectorAll([
      '[data-back-control]', '[data-share-channel]', '[data-referral-verify]', '[data-referral-store-entry]',
      '[data-appointment-field]', '[data-appointment-confirm]', '[data-support-button]'
    ].join(','))).filter((node) => {
      const style = getComputedStyle(node); const rect = box(node);
      return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    }).map((node) => ({
      text: node.getAttribute('aria-label') || node.textContent.trim().replace(/\s+/g, ' ').slice(0, 50),
      width: box(node).width,
      height: box(node).height,
    }));
    const compactSelector = '.tab span,.tabcode span,.referral-stage-list li,.legacy-poster__code,.benefit-strip span,.referral-summary-grid span,.appointment-field__label,.appointment-boundary';
    const compactNodes = new Set(document.querySelectorAll(compactSelector));
    const textNodes = Array.from(document.querySelectorAll('.app-shell *')).filter((node) => {
      if (node instanceof SVGElement || !visible(node)) return false;
      return Array.from(node.childNodes).some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    }).map((node) => ({
      text: node.textContent.trim().replace(/\s+/g, ' ').slice(0, 50),
      size: Number.parseFloat(getComputedStyle(node).fontSize),
      compact: compactNodes.has(node) || node.matches('small,.legacy-poster__inviter,.invitee-meta,.referral-record-head small,.referral-record-head strong'),
    }));
    const key = ${JSON.stringify(selectors)}.map((selector) => ({ selector, count:document.querySelectorAll(selector).length, visible:Array.from(document.querySelectorAll(selector)).some(visible) }));
    return {
      width:innerWidth,
      height:innerHeight,
      docScroll:document.documentElement.scrollWidth,
      bodyScroll:document.body.scrollWidth,
      shell:box(document.querySelector('.app-shell')),
      scroll:{ count:document.querySelectorAll('.app-scroll').length, top:scroll?.scrollTop || 0, max:Math.max(0,(scroll?.scrollHeight || 0)-(scroll?.clientHeight || 0)), overflow:scroll ? getComputedStyle(scroll).overflowY : '' },
      header:box(header),
      footer:box(footer),
      support:visible(support) ? box(support) : null,
      fixedControlOverlaps,
      fixedContentOverlaps,
      contentCandidateCount:contentCandidates.length,
      persistentRegionCount:persistentRegions.length,
      appliedOverlayExclusions,
      majorControls,
      textNodes,
      key,
      appointmentTabbars:${JSON.stringify(name === 'appointment')} ? Array.from(document.querySelectorAll('.tabbar')).filter(visible).length : 0,
      appointmentState:${JSON.stringify(name === 'appointment')} ? {
        store:document.querySelector('[data-appointment-entry]')?.dataset.storeId || '',
        source:new URLSearchParams(location.search).get('flow'),
      } : null,
      r4Record:${JSON.stringify(name === 'r4')} ? {
        count:document.querySelectorAll('[data-referral-record]').length,
        id:document.querySelector('[data-referral-record]')?.dataset.referralId || '',
        stage:window.AmplifonDemoStore.getState().referral.currentStage,
      } : null,
    };
  })()`);

  const context = label(name, viewport, fontScale, position);
  check(snapshot.width === viewport.width && snapshot.height === viewport.height, `${context}: viewport mismatch ${snapshot.width}x${snapshot.height}`);
  check(snapshot.docScroll === snapshot.width && snapshot.bodyScroll <= snapshot.width, `${context}: horizontal overflow ${snapshot.docScroll}/${snapshot.bodyScroll}`);
  check(snapshot.shell && Math.abs(snapshot.shell.width - viewport.width) <= 1 && Math.abs(snapshot.shell.height - viewport.height) <= 1, `${context}: fixed shell does not fill viewport ${JSON.stringify(snapshot.shell)}`);
  check(snapshot.scroll.count === 1 && /auto|scroll/.test(snapshot.scroll.overflow), `${context}: expected one scrollable app region ${JSON.stringify(snapshot.scroll)}`);
  if (position === 'origin') check(snapshot.scroll.top === 0, `${context}: app scroll did not start at origin (${snapshot.scroll.top})`);
  else check(snapshot.scroll.top >= snapshot.scroll.max - 1, `${context}: app scroll did not reach end (${snapshot.scroll.top}/${snapshot.scroll.max})`);
  check(snapshot.header && snapshot.header.top >= -1 && snapshot.header.bottom <= snapshot.height + 1, `${context}: header escaped fixed shell ${JSON.stringify(snapshot.header)}`);
  check(snapshot.footer && snapshot.footer.top >= -1 && snapshot.footer.bottom <= snapshot.height + 1, `${context}: footer escaped fixed shell ${JSON.stringify(snapshot.footer)}`);
  check(snapshot.fixedControlOverlaps.length === 0, `${context}: fixed controls overlap ${JSON.stringify(snapshot.fixedControlOverlaps)}`);
  check(snapshot.contentCandidateCount > 0, `${context}: fixed/content overlap gate is vacuous (no visible app content)`);
  check(snapshot.persistentRegionCount >= 2, `${context}: fixed/content overlap gate is vacuous (only ${snapshot.persistentRegionCount} persistent region)`);
  check(snapshot.fixedContentOverlaps.length === 0, `${context}: fixed header/footer/400 obscures visible app content ${JSON.stringify(snapshot.fixedContentOverlaps)}`);
  for (const item of snapshot.key) check(item.count > 0 && item.visible, `${context}: required selector ${item.selector} missing or unreachable ${JSON.stringify(item)}`);
  for (const control of snapshot.majorControls) check(control.width >= 44 && control.height >= 44, `${context}: control below 44x44 ${JSON.stringify(control)}`);
  if (fontScale === 1.25) {
    const compactTooSmall = snapshot.textNodes.filter((node) => node.compact && node.size < 12);
    const bodyTooSmall = snapshot.textNodes.filter((node) => !node.compact && node.size < 14);
    check(compactTooSmall.length === 0, `${context}: compact labels below 12px ${JSON.stringify(compactTooSmall)}`);
    check(bodyTooSmall.length === 0, `${context}: body copy below 14px ${JSON.stringify(bodyTooSmall)}`);
  }
  check(snapshot.appointmentTabbars === 0, `${context}: appointment must not render a tab bar`);
  if (snapshot.appointmentState) check(snapshot.appointmentState.store === 'STORE-XUHUI-001' && snapshot.appointmentState.source === 'referral', `${context}: appointment lost referral store context ${JSON.stringify(snapshot.appointmentState)}`);
  if (snapshot.r4Record) check(snapshot.r4Record.count === 1 && snapshot.r4Record.id === 'REF-DEMO-001' && snapshot.r4Record.stage === 'BOUND', `${context}: R4 must expose canonical BOUND referral record ${JSON.stringify(snapshot.r4Record)}`);
  return snapshot;
}

async function inspectScenario(cdp, route, name, selectors, viewport, fontScale) {
  await navigate(cdp, route, viewport, fontScale);
  if (name === 'r4') await setBoundMemberFixture(cdp);
  const origin = await inspectPosition(cdp, route, name, selectors, viewport, fontScale, 'origin');
  const fixedAtOrigin = { header:origin.header, footer:origin.footer, support:origin.support };
  const end = await inspectPosition(cdp, route, name, selectors, viewport, fontScale, 'end');
  for (const region of ['header', 'footer', 'support']) {
    const before = fixedAtOrigin[region]; const after = end[region];
    check(!before || !after || ['left', 'top', 'width', 'height'].every((key) => Math.abs(before[key] - after[key]) <= 1), `${label(name, viewport, fontScale, 'scroll')}: ${region} moved ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  }
}

async function capture(cdp, route, viewport, filename, { fontScale = 1, fixture } = {}) {
  await navigate(cdp, route, viewport, fontScale);
  if (fixture === 'bound-r3') {
    await cdp.click('[data-referral-verify]');
    await cdp.waitFor("window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND' && !document.querySelector('[data-referral-bound-state]').hidden", 'R3 BOUND capture');
    await cdp.stabilize({ resetScroll: true });
  }
  if (fixture === 'bound-r4') await setBoundMemberFixture(cdp);
  await cdp.screenshot(path.join(screenshots, filename));
}

await mkdir(screenshots, { recursive: true });
const cdp = await launchBrowser(root);
try {
  for (const fontScale of [1, 1.25]) for (const viewport of [MOBILE_390, MOBILE_430]) {
    for (const scenario of scenarios) await inspectScenario(cdp, ...scenario, viewport, fontScale);
  }
  if (failures.length === 0) {
    await capture(cdp, scenarios[0][0], MOBILE_390, 'referral-legacy-r2-390x844.png');
    await capture(cdp, scenarios[0][0], MOBILE_390, 'referral-legacy-r2-390x844-font125.png', { fontScale:1.25 });
    await capture(cdp, scenarios[0][0], MOBILE_430, 'referral-legacy-r2-430x932.png');
    await capture(cdp, scenarios[1][0], MOBILE_390, 'referral-legacy-r3-390x844.png');
    await capture(cdp, scenarios[1][0], MOBILE_390, 'referral-legacy-r3-bound-390x844.png', { fixture:'bound-r3' });
    await capture(cdp, scenarios[2][0], MOBILE_390, 'referral-legacy-r4-bound-390x844.png', { fixture:'bound-r4' });
    await capture(cdp, scenarios[3][0], MOBILE_390, 'referral-appointment-entry-390x844.png');
    await capture(cdp, scenarios[3][0], MOBILE_430, 'referral-appointment-entry-430x932.png');
  }
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Referral legacy fidelity violations (${failures.length}):\n${failures.map((failure) => `- ${failure}`).join('\n')}`);
console.log('PASS referral legacy geometry at origin and scroll end: overflow 0, overlap 0, fixed shell stable');
console.log('PASS referral legacy accessibility: 125% body/compact floors 14/12px and major controls >=44x44');
console.log('PASS appointment referral context and no appointment tab bar');
console.log('PASS eight named referral legacy acceptance images captured');
