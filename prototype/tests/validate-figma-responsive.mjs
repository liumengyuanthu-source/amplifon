import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DESKTOP_1440, MOBILE_390, MOBILE_430, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screenshots = path.join(root, 'artifacts', 'screenshots');
const MOBILE_375 = { width: 375, height: 812, mobile: true };
const mobilePages = [
  'home.html', 'service.html', 'code.html', 'benefits.html', 'me.html', 'points.html',
  'hearing-test.html', 'stores.html', 'store-detail.html', 'mall.html', 'mall-product.html',
  'mall-confirm.html', 'mall-address.html', 'products.html', 'product-detail.html',
  'r1.html', 'r2.html', 'r3.html', 'r4.html',
];
const primaryPages = new Set(['home.html', 'service.html', 'code.html', 'benefits.html', 'me.html', 'stores.html', 'mall-confirm.html', 'r2.html', 'r3.html', 'r4.html']);
const primaryNavigationPages = new Set(['home.html', 'service.html', 'code.html', 'benefits.html', 'me.html']);
const keySelectors = {
  'home.html': '[data-identity-summary]', 'service.html': '[data-hearing-entry]', 'code.html': '[data-guest-verify],[data-member-qr]',
  'benefits.html': '[data-guest-verify],[data-member-private]', 'me.html': '[data-personal-module]', 'points.html': '[data-commerce-access],[data-member-private]',
  'hearing-test.html': '[data-hearing-intro]', 'stores.html': '[data-store-list]', 'store-detail.html': '[data-store-detail]',
  'mall.html': '[data-commerce-access],a.item[href="mall-product.html"]', 'mall-product.html': '[data-commerce-access],[data-redeem-entry]',
  'mall-confirm.html': '[data-commerce-access],[data-confirm]', 'mall-address.html': '[data-commerce-access],[data-save-address]',
  'products.html': '[data-product-card],[data-product-access]', 'product-detail.html': '[data-product-field],[data-product-access]', 'r1.html': '.hero',
  'r2.html': '[data-referral-poster]', 'r3.html': '[data-invitee-landing]', 'r4.html': '[data-referral-progress],[data-referral-access]',
};
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const stateLabel = (file, viewport, scale) => `${file} @ ${viewport.width}x${viewport.height} font=${scale * 100}%`;

async function navigateWithQuery(cdp, file, viewport, query = '', fontScale = 1) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width, height: viewport.height, screenWidth: viewport.width, screenHeight: viewport.height,
    deviceScaleFactor: 1, mobile: viewport.mobile,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', viewport.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await cdp.send('Page.navigate', { url: `${pathToFileURL(path.join(root, 'screens', file)).href}${query}` });
  await cdp.waitFor("document.readyState === 'complete'", `${file}${query} load`);
  await cdp.stabilize({ resetScroll: true });
  if (fontScale !== 1) {
    await cdp.evaluate(`(() => {
      const nodes = Array.from(document.querySelectorAll('body,body *'))
        .filter((node) => node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE' && (!(node instanceof SVGElement) || node.matches('text,tspan')))
        .map((node) => ({ node, size: Number.parseFloat(getComputedStyle(node).fontSize) }));
      for (const { node, size } of nodes) if (Number.isFinite(size) && size > 0) node.style.setProperty('font-size', (size * ${fontScale}) + 'px', 'important');
    })()`);
    await cdp.stabilize({ resetScroll: true });
  }
}

async function navigateForFormalCapture(cdp, file, viewport, fontScale = 1) {
  const query = file === 'r3.html' ? '?invitee=1&identity=invitee' : '?identity=member';
  await navigateWithQuery(cdp, file, viewport, query, fontScale);
}

async function inspectOrigin(cdp, file, viewport, fontScale, kind) {
  await navigateForFormalCapture(cdp, file, viewport, fontScale);
  const snapshot = await cdp.evaluate(`(() => {
    const box = (node) => { const r = node.getBoundingClientRect(); return { left:r.left, top:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height }; };
    const clipped = (node) => { const raw = box(node); let left=Math.max(0,raw.left), top=Math.max(0,raw.top), right=Math.min(innerWidth,raw.right), bottom=Math.min(innerHeight,raw.bottom); for (let parent=node.parentElement; parent; parent=parent.parentElement) { const s=getComputedStyle(parent); if (/(auto|scroll|hidden|clip)/.test(s.overflow+s.overflowX+s.overflowY)) { const r=box(parent); left=Math.max(left,r.left); top=Math.max(top,r.top); right=Math.min(right,r.right); bottom=Math.min(bottom,r.bottom); } } return {left,top,right,bottom,width:Math.max(0,right-left),height:Math.max(0,bottom-top)}; };
    const visible = (node) => { if (!node) return false; const r = clipped(node); const s = getComputedStyle(node); return !node.hidden && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0 && r.width > 0 && r.height > 0; };
    const shell = document.querySelector('.app-shell'); const scrolls = [...document.querySelectorAll('.app-scroll')];
    const scroll = scrolls[0]; const header = document.querySelector('.app-header'); const footer = document.querySelector('.app-footer');
    const back = document.querySelector('[data-back-control]'); const support = document.querySelector('[data-support-button]');
    const keyNodes = [...document.querySelectorAll(${JSON.stringify(keySelectors[file])})];
    const first = { header: box(header), footer: box(footer), support: support ? box(support) : null, scrollTop: scroll?.scrollTop, maxScroll: Math.max(0, (scroll?.scrollHeight || 0) - (scroll?.clientHeight || 0)) };
    if (scroll && first.maxScroll > 1) scroll.scrollTop = Math.min(120, first.maxScroll);
    const moved = { header: box(header), footer: box(footer), support: support ? box(support) : null, scrollTop: scroll?.scrollTop };
    if (scroll) scroll.scrollTop = 0;
    const same = (a,b) => !a || !b || (Math.abs(a.top-b.top) <= 1 && Math.abs(a.left-b.left) <= 1 && Math.abs(a.width-b.width) <= 1 && Math.abs(a.height-b.height) <= 1);
    const overlap = (a,b) => a && b && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const content = [...(scroll?.querySelectorAll('a,button,[role="button"],h1,h2,h3,p,b,span') || [])].filter(visible);
    return {
      width: innerWidth, height: innerHeight, docScroll: document.documentElement.scrollWidth, bodyScroll: document.body.scrollWidth, windowY: scrollY,
      shell: shell ? box(shell) : null, shellStage: shell?.classList.contains('is-desktop-stage'), scrollCount: scrolls.length,
      scrollOverflow: scroll ? getComputedStyle(scroll).overflowY : '', first, moved, headerVisible: visible(header), footerVisible: visible(footer),
      back: back ? { visible: visible(back), width: box(back).width, height: box(back).height } : null,
      support: support ? { visible: visible(support), width: box(support).width, height: box(support).height } : null,
      key: { count: keyNodes.length, visible: keyNodes.some(visible) }, fixedStable: same(first.header,moved.header) && same(first.footer,moved.footer) && same(first.support,moved.support),
      supportObscures: first.support && first.maxScroll < first.support.height + 16
        ? content.some((node) => overlap(first.support, clipped(node)))
        : false,
    };
  })()`);
  const context = stateLabel(file, viewport, fontScale);
  check(snapshot.width === viewport.width && snapshot.height === viewport.height, `${context}: viewport mismatch`);
  check(snapshot.docScroll === snapshot.width && snapshot.bodyScroll <= snapshot.width, `${context}: horizontal overflow ${snapshot.docScroll}/${snapshot.bodyScroll}`);
  check(snapshot.scrollCount === 1 && /auto|scroll/.test(snapshot.scrollOverflow), `${context}: requires exactly one scroll origin, got ${snapshot.scrollCount}/${snapshot.scrollOverflow}`);
  check(snapshot.windowY === 0 && snapshot.first.scrollTop === 0, `${context}: capture did not start at scroll origin (${snapshot.windowY}/${snapshot.first.scrollTop})`);
  check(snapshot.headerVisible && snapshot.footerVisible && snapshot.fixedStable, `${context}: header/footer/support must remain fixed while app-scroll changes`);
  if (primaryNavigationPages.has(file)) {
    check(snapshot.back && !snapshot.back.visible, `${context}: primary Figma tab must not expose a duplicate return control`);
  } else {
    check(snapshot.back?.visible && snapshot.back.width >= 44 && snapshot.back.height >= 44, `${context}: visible return control must be >=44px`);
  }
  check(snapshot.support?.visible && snapshot.support.width >= 44 && snapshot.support.height >= 44 && !snapshot.supportObscures, `${context}: 400 control is missing, undersized, or obscures content`);
  check(snapshot.key.count > 0 && snapshot.key.visible, `${context}: required key selector ${keySelectors[file]} must exist and be visible at origin`);
  if (kind === 'native') check(snapshot.shell && !snapshot.shellStage && Math.abs(snapshot.shell.width - viewport.width) <= 1, `${context}: native mobile shell mismatch`);
  if (kind === 'stage') check(snapshot.shellStage && Math.abs(snapshot.shell?.width - 390) <= 1 && Math.abs(snapshot.shell?.height - 844) <= 1, `${context}: desktop stage must remain 390x844`);
}

async function capture(cdp, filename, viewport) {
  const actual = await cdp.evaluate('({ width: innerWidth, height: innerHeight })');
  check(actual.width === viewport.width && actual.height === viewport.height,
    `${filename}: screenshot viewport mismatch ${actual.width}x${actual.height}, expected ${viewport.width}x${viewport.height}`);
  await cdp.screenshot(path.join(screenshots, filename));
}

async function inspectDashboard125(cdp, file) {
  await cdp.navigate(file, DESKTOP_1440, { fontScale: 1.25 });
  const kpis = await cdp.evaluate(`(() => Array.from(document.querySelectorAll('[data-dashboard-kpi]')).map((node) => {
    const range = document.createRange(); range.selectNodeContents(node);
    const card = node.closest('.ops-kpi');
    return { key: node.dataset.dashboardKpi, lines: range.getClientRects().length, overflow: node.scrollWidth > node.clientWidth + 1, cardOverflow: card.scrollHeight > card.clientHeight + 1 };
  }))()`);
  for (const kpi of kpis) {
    check(!kpi.overflow && !kpi.cardOverflow, `${file} @ 1440x900 font=125%: KPI ${kpi.key} is clipped`);
    if (kpi.key === 'stage') check(kpi.lines === 1, `${file} @ 1440x900 font=125%: stage KPI must remain on one line (${kpi.lines})`);
  }
}

function decodeRgbaPng(buffer) {
  const signature = '89504e470d0a1a0a';
  if (buffer.subarray(0, 8).toString('hex') !== signature) throw new Error('R2 pixel probe expected PNG');
  let offset = 8; let width; let height; let bytesPerPixel; const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset); const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buffer.subarray(offset + 8, offset + 8 + length); offset += 12 + length;
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bytesPerPixel = data[9] === 6 ? 4 : data[9] === 2 ? 3 : 0; if (data[8] !== 8 || !bytesPerPixel || data[12] !== 0) throw new Error(`R2 pixel probe requires 8-bit RGB/RGBA PNG (type=${data[9]})`); }
    if (type === 'IDAT') idat.push(data);
    if (type === 'IEND') break;
  }
  const raw = inflateSync(Buffer.concat(idat)); const stride = width * bytesPerPixel; const pixels = Buffer.alloc(stride * height); let source = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[source++]; const row = pixels.subarray(y * stride, (y + 1) * stride); const previous = y ? pixels.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x += 1) {
      const value = raw[source++]; const left = x >= bytesPerPixel ? row[x - bytesPerPixel] : 0; const up = previous ? previous[x] : 0; const upLeft = previous && x >= bytesPerPixel ? previous[x - bytesPerPixel] : 0;
      if (filter === 0) row[x] = value;
      else if (filter === 1) row[x] = (value + left) & 255;
      else if (filter === 2) row[x] = (value + up) & 255;
      else if (filter === 3) row[x] = (value + Math.floor((left + up) / 2)) & 255;
      else if (filter === 4) { const p = left + up - upLeft; const pa = Math.abs(p - left); const pb = Math.abs(p - up); const pc = Math.abs(p - upLeft); row[x] = (value + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft)) & 255; }
      else throw new Error(`R2 pixel probe unsupported PNG filter ${filter}`);
    }
  }
  return { width, height, bytesPerPixel, pixels };
}

function relativeLuminance([red, green, blue]) {
  const channel = (value) => { const normalized = value / 255; return normalized <= .03928 ? normalized / 12.92 : ((normalized + .055) / 1.055) ** 2.4; };
  return .2126 * channel(red) + .7152 * channel(green) + .0722 * channel(blue);
}

async function inspectR2BenefitStrip(cdp, viewport, fontScale) {
  await navigateWithQuery(cdp, 'r2.html', viewport, '?identity=member', fontScale);
  const probe = await cdp.evaluate(`(() => {
    const poster = document.querySelector('[data-referral-poster]'); const strip = poster?.querySelector('.benefit-strip');
    const rect = (node) => { const value = node.getBoundingClientRect(); return { left:value.left, top:value.top, right:value.right, bottom:value.bottom, width:value.width, height:value.height }; };
    const parse = (value) => { const match = value.match(/rgba?\\(([^)]+)\\)/); if (!match) return null; const parts = match[1].split(',').map(Number); return { rgb:parts.slice(0,3), alpha:parts.length === 4 ? parts[3] : 1 }; };
    const chips = Array.from(strip?.querySelectorAll('span') ?? []).map((chip) => { const style = getComputedStyle(chip); const bounds = rect(chip); const range = document.createRange(); range.selectNodeContents(chip); return { text:chip.textContent.trim(), bounds, scrollWidth:chip.scrollWidth, clientWidth:chip.clientWidth, lines:range.getClientRects().length, fontSize:Number.parseFloat(style.fontSize), color:parse(style.color), background:parse(style.backgroundColor) }; });
    return { poster: poster ? rect(poster) : null, strip: strip ? { ...rect(strip), scrollWidth:strip.scrollWidth, clientWidth:strip.clientWidth } : null, chips };
  })()`);
  const context = `R2 benefit strip @ ${viewport.width}x${viewport.height} font=${fontScale * 100}%`;
  const expected = ['约 30 分钟', '无需设备', '专属邀请'];
  check(probe.chips.length === 3, `${context}: requires three poster benefit chips, got ${probe.chips.length}`);
  check(JSON.stringify(probe.chips.map((chip) => chip.text)) === JSON.stringify(expected), `${context}: benefit copy must be exact ${JSON.stringify(expected)}, got ${JSON.stringify(probe.chips.map((chip) => chip.text))}`);
  check(probe.strip?.scrollWidth <= probe.strip?.clientWidth + 1, `${context}: benefit strip must not horizontally overflow (${probe.strip?.scrollWidth}/${probe.strip?.clientWidth})`);
  for (const chip of probe.chips) {
    check(chip.bounds.width > 0 && chip.bounds.height > 0 && chip.bounds.left >= probe.poster.left && chip.bounds.right <= probe.poster.right && chip.bounds.top >= probe.poster.top && chip.bounds.bottom <= probe.poster.bottom, `${context}: ${chip.text} must remain entirely within the poster`);
    check(chip.scrollWidth <= chip.clientWidth + 1 && chip.lines >= 1 && chip.lines <= 2 && chip.fontSize >= 12, `${context}: ${chip.text} must fit in at most two readable lines without overflow at >=12px (${chip.lines} lines)`);
    const contrast = chip.color && chip.background ? (Math.max(relativeLuminance(chip.color.rgb), relativeLuminance(chip.background.rgb)) + .05) / (Math.min(relativeLuminance(chip.color.rgb), relativeLuminance(chip.background.rgb)) + .05) : 0;
    check(chip.background?.alpha === 1 && contrast >= 4.5, `${context}: ${chip.text} needs opaque background and >=4.5 contrast (alpha=${chip.background?.alpha}, contrast=${contrast.toFixed(2)})`);
  }
  const image = decodeRgbaPng(Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true })).data, 'base64'));
  for (const chip of probe.chips) {
    const background = chip.background?.rgb || [0, 0, 0]; let nearest = { distance: Infinity, sample: [] };
    for (let x = Math.ceil(chip.bounds.left + 5); x <= Math.floor(chip.bounds.right - 5); x += 3) for (let y = Math.ceil(chip.bounds.top + 5); y <= Math.floor(chip.bounds.bottom - 5); y += 3) {
      const pixel = (y * image.width + x) * image.bytesPerPixel; const sample = [image.pixels[pixel], image.pixels[pixel + 1], image.pixels[pixel + 2]]; const distance = Math.hypot(sample[0] - background[0], sample[1] - background[1], sample[2] - background[2]);
      if (distance < nearest.distance) nearest = { distance, sample };
    }
    check(nearest.distance <= 24, `${context}: screenshot pixel probe for ${chip.text} does not contain its opaque chip background (${nearest.sample.join(',')} vs ${background.join(',')})`);
  }
}

const cdp = await launchBrowser(root);
try {
  console.log('INFO Chrome system Chrome');
  await mkdir(screenshots, { recursive: true });
  for (const fontScale of [1, 1.25]) {
    for (const file of mobilePages) {
      await inspectOrigin(cdp, file, MOBILE_390, fontScale, 'native');
      await inspectOrigin(cdp, file, MOBILE_430, fontScale, 'native');
      await inspectOrigin(cdp, file, DESKTOP_1440, fontScale, 'stage');
      await navigateForFormalCapture(cdp, file, MOBILE_390, fontScale);
      if (file === 'products.html' || file === 'product-detail.html') continue;
      if (file === 'r1.html' && fontScale === 1) {
        await navigateWithQuery(cdp, file, MOBILE_390, '?identity=member');
        await capture(cdp, 'figma-r1-member-390x844.png', MOBILE_390);
      } else if (fontScale === 1) await capture(cdp, `figma-${file.replace('.html', '')}-390x844-default.png`, MOBILE_390);
      else await capture(cdp, `figma-${file.replace('.html', '')}-390x844-font-125.png`, MOBILE_390);
    }
  }
  for (const file of mobilePages.filter((item) => primaryPages.has(item))) {
    await inspectOrigin(cdp, file, MOBILE_375, 1, 'native');
    await navigateForFormalCapture(cdp, file, MOBILE_375);
    await capture(cdp, `figma-${file.replace('.html', '')}-375x812-default.png`, MOBILE_375);
    await navigateForFormalCapture(cdp, file, MOBILE_430);
    await capture(cdp, `figma-${file.replace('.html', '')}-430x932-default.png`, MOBILE_430);
  }
  for (const [viewport, fontScale] of [[MOBILE_375, 1], [MOBILE_390, 1], [MOBILE_430, 1], [MOBILE_390, 1.25]]) await inspectR2BenefitStrip(cdp, viewport, fontScale);

  // Required state captures are independently reloaded so fixture state cannot leak into another image.
  for (const identity of ['guest', 'member', 'invitee']) { await navigateWithQuery(cdp, 'home.html', MOBILE_390, `?identity=${identity}`); await capture(cdp, `figma-home-${identity}-390x844.png`, MOBILE_390); }
  for (const file of ['products.html', 'product-detail.html']) for (const identity of ['guest', 'member']) {
    await navigateWithQuery(cdp, file, MOBILE_390, `?identity=${identity}`);
    await capture(cdp, `figma-${file.replace('.html', '')}-${identity}-390x844.png`, MOBILE_390);
  }
  await navigateWithQuery(cdp, 'r2.html', MOBILE_390, '?identity=member'); await cdp.click('[data-action="share"]');
  check(await cdp.evaluate("!document.querySelector('.referral-share-sheet')?.hidden"), 'R2 share modal must be visible'); await capture(cdp, 'figma-r2-share-modal-390x844.png', MOBILE_390);
  await navigateWithQuery(cdp, 'r3.html', MOBILE_390, '?invitee=1&identity=invitee');
  await cdp.evaluate("document.querySelector('[data-referral-phone]').value = '8826'"); await cdp.click('[data-referral-verify]');
  await cdp.waitFor("window.AmplifonDemoStore.getState().identity.mode === 'INVITEE' && window.AmplifonDemoStore.getState().referral.currentStage === 'BOUND'", 'R3 bound invitee state');
  check(await cdp.evaluate("!document.querySelector('[data-invitee-completion]')?.hidden"), 'R3 bound invitee completion must render'); await capture(cdp, 'figma-r3-invitee-390x844.png', MOBILE_390);
  await navigateWithQuery(cdp, 'r4.html', MOBILE_390, '?identity=member'); await cdp.evaluate("window.AmplifonDemoStore.reset(); window.AmplifonDemoStore.setIdentity('MEMBER'); ['SHARED','VIEWED','AUTHORIZED','BOUND','ARRIVED','TESTED','PURCHASED'].forEach(window.AmplifonDemoStore.advance); window.AmplifonDemoStore.issueReferralReward(500);"); await cdp.stabilize({ resetScroll: true });
  check(await cdp.evaluate("window.AmplifonDemoStore.getState().referral.rewardStatus === 'ISSUED'"), 'R4 reward state must persist'); await capture(cdp, 'figma-r4-rewarded-390x844.png', MOBILE_390);
  for (const [state, query] of [['guest', '?identity=guest'], ['member', '?identity=member'], ['low-balance', '?identity=member&fixture=low-balance']]) {
    await navigateWithQuery(cdp, 'mall-confirm.html', MOBILE_390, query); await capture(cdp, `figma-commerce-${state}-390x844.png`, MOBILE_390);
  }
  await navigateWithQuery(cdp, 'stores.html', MOBILE_390); await cdp.click('[data-store-action="phone"]'); check(await cdp.evaluate("!!document.querySelector('[data-store-feedback]')?.textContent.trim()"), 'store phone action must show demo feedback'); await capture(cdp, 'figma-stores-action-390x844.png', MOBILE_390);
  await navigateWithQuery(cdp, 'store-detail.html', MOBILE_390); await cdp.click('[data-store-action="select"]'); check(await cdp.evaluate("!!document.querySelector('[data-store-feedback]')?.textContent.trim()"), 'store detail action must show demo feedback'); await capture(cdp, 'figma-store-detail-action-390x844.png', MOBILE_390);
  for (const [file, name] of [['dashboard.html', 'hq'], ['dashboard_store.html', 'store']]) {
    await inspectDashboard125(cdp, file);
    for (const [scale, suffix] of [[1, 'default'], [1.25, 'font-125']]) { await cdp.navigate(file, DESKTOP_1440, { fontScale: scale }); await capture(cdp, `figma-dashboard-${name}-1440x900-${suffix}.png`, DESKTOP_1440); }
  }
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Figma responsive visual violations (${failures.length}):\n${failures.map((item) => `- ${item}`).join('\n')}`);
console.log('PASS 19 mobile pages at 390x844, 430x932, desktop 390x844 stage, and 125% font scale');
console.log('PASS 375x812 primary-route acceptance, origin-only one-scroll validation, fixed shell, visible return, and non-obscuring 400 control');
console.log('PASS formal screenshots: mobile baseline/font125 plus explicit product identity, referral, commerce, store-action, HQ, and store-dashboard states');
