import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const BACK_TARGETS = {
  'home.html': '../index.html',
  'service.html': 'home.html',
  'code.html': 'home.html',
  'benefits.html': 'home.html',
  'me.html': 'home.html',
  'points.html': 'benefits.html',
  'hearing-test.html': 'service.html',
  'stores.html': 'service.html',
  'appointment.html': 'stores.html?flow=referral&invitee=LEAD-DEMO-001',
  'store-detail.html': 'stores.html',
  'mall.html': 'benefits.html',
  'mall-product.html': 'mall.html',
  'mall-confirm.html': 'mall-product.html',
  'mall-address.html': 'mall-confirm.html',
  'products.html': 'me.html',
  'product-detail.html': 'products.html',
  'r1.html': 'home.html',
  'r2.html': 'r1.html',
  'r3.html': 'r1.html',
  'r4.html': 'r1.html',
};

function countMatches(source, pattern) {
  return Array.from(source.matchAll(pattern)).length;
}

function captureRegion(html, className) {
  const openPattern = new RegExp(`<([a-z]+)\\b[^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*>`, 'i');
  const openMatch = openPattern.exec(html);
  assert.ok(openMatch, `missing ${className} region`);

  const tag = openMatch[1].toLowerCase();
  const start = openMatch.index + openMatch[0].length;
  const tokenPattern = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi');
  tokenPattern.lastIndex = start;

  let depth = 1;
  for (let token = tokenPattern.exec(html); token; token = tokenPattern.exec(html)) {
    if (token[0][1] === '/') depth -= 1;
    else depth += 1;

    if (depth === 0) return html.slice(start, token.index);
  }

  assert.fail(`unclosed ${className} region`);
}

function loadManifest() {
  const manifestFile = join(root, 'shared', 'page-manifest.js');
  const source = readFileSync(manifestFile, 'utf8');
  const context = { window: {}, globalThis: {} };
  context.window.window = context.window;
  context.globalThis = context.window;
  vm.runInNewContext(source, context, { filename: manifestFile });
  return context.window.AMPLIFON_PAGE_MANIFEST;
}

const manifest = loadManifest();
const mobilePages = manifest.filter((entry) => entry.kind === 'mobile');

assert.equal(mobilePages.length, 20, 'manifest should expose 20 mobile pages');
assert.deepEqual(
  Object.fromEntries(mobilePages.map((entry) => [entry.file, entry.backTarget])),
  BACK_TARGETS,
  'mobile backTarget map should match the fixed navigation contract',
);

const shellCssPath = join(root, 'shared', 'prototype-shell.css');
const shellJsPath = join(root, 'shared', 'prototype-shell.js');
assert.ok(existsSync(shellCssPath), 'shared/prototype-shell.css should exist');
assert.ok(existsSync(shellJsPath), 'shared/prototype-shell.js should exist');

const shellCss = readFileSync(shellCssPath, 'utf8');
const shellJs = readFileSync(shellJsPath, 'utf8');
const mobileFixCss = readFileSync(join(root, 'shared', 'mobile-fix.css'), 'utf8');
const figmaCss = readFileSync(join(root, 'shared', 'figma-section1.css'), 'utf8');

assert.match(shellCss, /\.app-shell\s*\{[^}]*height:\s*100dvh/s, 'shell should own the viewport height');
assert.match(shellCss, /--figma-page-pad/, 'shell should consume the Figma page padding token');
assert.match(shellCss, /\.app-shell\s*\{[^}]*background:\s*var\(--figma-rose\)/s, 'shell background should use a defined Section 1 token');
assert.match(shellCss, /\.app-footer \.tabbar :is\(\.tab,\.tabcode\)\s*\{[^}]*flex:\s*1[^}]*flex-direction:\s*column[^}]*align-items:\s*center[^}]*min-width:\s*var\(--figma-control-min\)/s, 'shared tab controls should use tokenized equal-width centered geometry');
assert.match(shellCss, /\.app-scroll\s*\{[^}]*overflow-y:\s*auto/s, 'app-scroll should be the vertical scroller');
assert.match(shellCss, /\.app-back\s*\{[^}]*min-width:\s*var\(--figma-control-min\)/s, 'back control width should use the 44px Figma token');
assert.match(shellCss, /\.app-back\s*\{[^}]*min-height:\s*var\(--figma-control-min\)/s, 'back control height should use the 44px Figma token');
assert.match(shellJs, /window\.AmplifonShell/, 'shell should expose window.AmplifonShell');
assert.match(shellJs, /data-back-control/, 'shell should create or manage the semantic back control');
assert.match(shellJs, /history\.back\(\)/, 'shell should use browser history for valid same-origin history');
assert.match(shellJs, /footer\.footer/, 'shell should recognize footer.footer fixed action bars');
assert.match(shellJs, /openSupport/, 'shell should expose a shared support dialog opener');
assert.match(shellJs, /data-support-button/, 'shell should inject one semantic support button');
assert.match(shellJs, /data-support-dialog/, 'shell should inject one semantic support dialog');
assert.match(shellJs, /data-support-fallback/, 'shell should consume fallback-only personal modules');
assert.match(shellJs, /data-support-action="phone"/, 'support dialog should include a phone demo action');
assert.match(shellJs, /data-support-action="stores"/, 'support dialog should include a store finder action');
assert.doesNotMatch(shellJs, /tel:/i, 'support shell must not use tel: in the demo');
assert.match(figmaCss, /--figma-control-min:\s*44px/, 'Figma control token should define the 44px minimum');
assert.match(shellCss, /\.support-fab\s*\{[^}]*min-width:\s*calc\(var\(--figma-control-min\)\s*\+\s*8px\)/s, 'support button width should derive its 52px minimum from the Figma control token');
assert.match(shellCss, /\.support-fab\s*\{[^}]*min-height:\s*calc\(var\(--figma-control-min\)\s*\+\s*8px\)/s, 'support button height should derive its 52px minimum from the Figma control token');
assert.match(shellCss, /\.support-dialog__action\s*\{[^}]*min-height:\s*(?:4[4-9]|[5-9]\d)px/s, 'support dialog actions should be at least 44px tall');
assert.doesNotMatch(mobileFixCss, /\.tabbar\s*\{[^}]*position:\s*fixed\s*!important/s, 'mobile fix should not compete with grid-owned tabbar placement');

for (const page of mobilePages) {
  const pagePath = join(root, 'screens', page.file);
  const html = readFileSync(pagePath, 'utf8');
  page.backTarget = page.backTarget.replace('?', '\\?').replaceAll('&', '&(?:amp;)?');
  assert.match(html, new RegExp(`data-page-title="${page.title}"`), `${page.file} data-page-title`);
  assert.match(html, new RegExp(`data-back-target="${page.backTarget.replace('.', '\\.')}"`), `${page.file} data-back-target`);
  assert.equal(countMatches(html, /prototype-shell\.css/g), 1, `${page.file} should load prototype-shell.css once`);
  assert.equal(countMatches(html, /figma-section1\.css/g), 1, `${page.file} theme singleton`);
  assert.equal(countMatches(html, /prototype-shell\.js/g), 1, `${page.file} should load prototype-shell.js once`);
  assert.equal(countMatches(html, /page-manifest\.js/g), 1, `${page.file} should load page-manifest.js once`);
  assert.equal(countMatches(html, /prototype-runtime\.js/g), 1, `${page.file} should load the business runtime once`);
  assert.equal(countMatches(html, /data-back-control/g), 1, `${page.file} should have one semantic back control`);
  assert.doesNotMatch(html, /tel:/i, `${page.file} should not contain tel: links in the demo`);
  assert.match(html, /class="[^"]*\bapp-shell\b[^"]*"/, `${page.file} should contain the shared shell`);
  assert.match(html, /class="[^"]*\bapp-header\b[^"]*"/, `${page.file} should contain the fixed header region`);
  assert.match(html, /class="[^"]*\bapp-scroll\b[^"]*"/, `${page.file} should contain the only scroll region`);
  assert.match(html, /class="[^"]*\bapp-footer\b[^"]*"/, `${page.file} should contain the fixed footer region`);

  const appScroll = captureRegion(html, 'app-scroll');
  assert.doesNotMatch(appScroll, /<header\b[^>]*>\s*<a\b[^>]*>\s*‹\s*<\/a>/, `${page.file} should not keep a legacy header back link in app-scroll`);
  assert.doesNotMatch(appScroll, /<a\b[^>]*class="[^"]*\bback\b[^"]*"[^>]*>\s*‹\s*<\/a>/, `${page.file} should not keep a legacy floating back link in app-scroll`);

  if (/<footer class="footer">/.test(html)) {
    const appFooter = captureRegion(html, 'app-footer');
    assert.doesNotMatch(appScroll, /<footer class="footer">/, `${page.file} footer.footer should not remain in app-scroll`);
    assert.match(appFooter, /<footer class="footer">/, `${page.file} footer.footer should be in app-footer`);
    assert.doesNotMatch(appFooter, /class="[^"]*\btabbar\b[^"]*"/, `${page.file} should not mix tabbar and footer.footer in app-footer`);
  }
}

console.log('PASS mobile shell contract');
console.log('PASS fixed mobile backTarget map');
console.log('PASS 20 mobile page metadata and singleton runtime references');
