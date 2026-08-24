import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { scanOutboundReferences } from './outbound-scanner.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(root, '..');
const MOBILE = ['home', 'service', 'code', 'benefits', 'me', 'points', 'hearing-test', 'stores', 'appointment', 'store-detail', 'mall', 'mall-product', 'mall-confirm', 'mall-address', 'products', 'product-detail', 'r1', 'r2', 'r3', 'r4'];
const PC = ['dashboard', 'dashboard_store', 'analytics', 'members', 'ambassadors', 'rewards', 'rules', 'reports', 'exceptions', 'store-workbench'];
const INDEX_KEY_LABELS = { r1: 'MEMBER · 王阿姨', r2: 'MEMBER · 王阿姨', r3: 'INVITEE · 李伯伯', r4: 'MEMBER · 王阿姨' };
const LOCAL_REF_PATTERN = /\b(?:href|src)\s*=\s*(["'])([^"']+)\1/g;
const INDEX_CARD_PATTERN = /<a\b(?=[^>]*\bclass="card")(?=[^>]*\bhref="screens\/([^"?.]+)\.html(?:\?[^"#]*)?")[^>]*><span class="tag ([mp])">([^<]+)<\/span><b>([^<]+)<\/b><span>([^<]+)<\/span><\/a>/g;
const BODY_TAG_PATTERN = /<body\b[^>]*>/i;
const externalUrls = [];

function assertInventoryExists() {
  const missing = [];

  for (const name of [...MOBILE, ...PC]) {
    const relativePath = join('screens', `${name}.html`);
    if (!existsSync(join(root, relativePath))) {
      missing.push(relativePath);
    }
  }

  if (!existsSync(join(root, 'assets', 'demo-qr.svg'))) {
    missing.push(join('assets', 'demo-qr.svg'));
  }

  assert.equal(
    missing.length,
    0,
    `Missing inventory:\n${missing.map((item) => `- ${item}`).join('\n')}`,
  );
}

function assertLocalRefsExist(filePath) {
  const html = readFileSync(filePath, 'utf8');
  externalUrls.push(...scanOutboundReferences(filePath, html));
  const seen = [];
  for (const match of html.matchAll(LOCAL_REF_PATTERN)) {
    const ref = match[2];
    if (
      !ref ||
      ref.startsWith('#') ||
      ref.startsWith('data:') ||
      ref.startsWith('javascript:') ||
      /^[a-z]+:/i.test(ref)
    ) {
      continue;
    }
    const resolved = normalize(join(dirname(filePath), ref.split('?')[0].split('#')[0]));
    seen.push([ref, resolved]);
    assert.ok(existsSync(resolved), `${filePath} -> missing local ref ${ref}`);
  }
  return seen;
}

function loadManifest() {
  const manifestFile = join(root, 'shared', 'page-manifest.js');
  assert.ok(existsSync(manifestFile), 'shared/page-manifest.js');
  const source = readFileSync(manifestFile, 'utf8');
  const context = { window: {}, globalThis: {} };
  context.window.window = context.window;
  context.globalThis = context.window;
  vm.runInNewContext(source, context, { filename: manifestFile });
  const manifest = context.window.AMPLIFON_PAGE_MANIFEST;
  assert.ok(Array.isArray(manifest), 'window.AMPLIFON_PAGE_MANIFEST should be an array');
  return manifest;
}

function getOpeningBodyTag(html, fileLabel) {
  const bodyTags = html.match(/<body\b[^>]*>/gi) ?? [];
  assert.equal(bodyTags.length, 1, `${fileLabel} should contain exactly one opening body tag`);
  return bodyTags[0];
}

function assertIndexGroups() {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(html, /会员小程序 20 页/, 'index should label 20 mobile pages');
  assert.match(html, /运营后台 10 页/, 'index should label 10 pc pages');
  assert.match(html, /v2026\.08\.24/, 'prototype index should expose the current delivery version');
  assert.match(html, /<a class="p" href="screens\/home\.html\?identity=member">从首页开始移动端演示<\/a>/, 'index primary mobile entry should start from member home');
  assert.match(html, /<a class="s" href="screens\/dashboard\.html">进入运营管理端<\/a>/, 'index secondary entry');
  const mobileEntryPosition = html.indexOf('<a class="p" href="screens/home.html?identity=member">从首页开始移动端演示</a>');
  const dashboardEntryPosition = html.indexOf('<a class="s" href="screens/dashboard.html">进入运营管理端</a>');
  assert.ok(mobileEntryPosition < dashboardEntryPosition, 'index should present the mobile entry before the dashboard entry');

  const cards = Array.from(html.matchAll(INDEX_CARD_PATTERN), (match) => ({
    file: `${match[1]}.html`,
    tagClass: match[2],
    tagText: match[3],
    key: match[5],
  }));

  assert.equal(cards.length, MOBILE.length + PC.length, 'index should expose 30 page cards');

  for (const name of MOBILE) {
    const file = `${name}.html`;
    const card = cards.find((entry) => entry.file === file);
    assert.ok(card, `index card for ${file}`);
    assert.equal(card.tagClass, 'm', `${file} should stay in mobile group`);
    assert.equal(card.tagText, '移动', `${file} mobile tag text`);
    assert.equal(card.key, INDEX_KEY_LABELS[name] || name, `${file} key/fixture label`);
  }

  for (const name of PC) {
    const file = `${name}.html`;
    const card = cards.find((entry) => entry.file === file);
    assert.ok(card, `index card for ${file}`);
    assert.equal(card.tagClass, 'p', `${file} should stay in pc group`);
    assert.equal(card.tagText, 'PC', `${file} pc tag text`);
    assert.equal(card.key, name, `${file} key label`);
  }
}

function assertRootDeliveryIndex() {
  const filePath = join(repoRoot, 'index.html');
  const html = readFileSync(filePath, 'utf8');
  assert.match(html, /data-version="amplifon-phase1-v2026\.08\.24"/, 'root index should expose the current delivery version');
  assert.match(html, /20 移动页面/, 'root index should expose 20 mobile pages');
  assert.match(html, /10 PC 页面/, 'root index should expose 10 PC pages');
  assert.match(html, /23\/23 Validators/, 'root index should expose the current validator count');
  assert.match(html, /href="prototype\/screens\/home\.html\?identity=member"/, 'root index mobile CTA should open the latest member home');
  assert.match(html, /href="prototype\/index\.html"/, 'root index should link the current page directory');
  assert.match(html, /href="prototype\/docs\/brd-phase1\.md"/, 'root index should link the current BRD');
  assert.match(html, /href="prototype\/docs\/frontend-backend-contract\.md"/, 'root index should link the current integration contract');
  assert.match(html, /href="prototype\/docs\/test-cases\.md"/, 'root index should link the current test cases');
  assert.match(html, /href="prototype\/artifacts\/verification-report\.md"/, 'root index should link the current verification report');
  assert.doesNotMatch(html, /outputs\/amplifon-phase1-clickable-v1/, 'root index must not route to the superseded clickable package');
  assertLocalRefsExist(filePath).forEach((entry) => localRefs.push(entry));
}

assert.equal(MOBILE.length, 20);
assert.equal(PC.length, 10);

assertInventoryExists();
assertIndexGroups();

const manifest = loadManifest();
assert.equal(manifest.filter((entry) => entry.kind === 'mobile').length, 20, 'manifest mobile count');
assert.equal(manifest.filter((entry) => entry.kind === 'pc').length, 10, 'manifest pc count');
assert.deepEqual(
  Array.from(manifest, (entry) => entry.file),
  [...MOBILE, ...PC].map((name) => `${name}.html`),
  'manifest file order',
);

for (const entry of manifest) {
  assert.ok(entry.title, `${entry.file} title`);
  assert.ok(entry.screenId, `${entry.file} screenId`);
  if (entry.kind === 'mobile') {
    assert.ok(entry.backTarget, `${entry.file} backTarget`);
  }
}

const localRefs = [];
assertRootDeliveryIndex();
assertLocalRefsExist(join(root, 'index.html')).forEach((entry) => localRefs.push(entry));
for (const name of [...MOBILE, ...PC]) {
  assertLocalRefsExist(join(root, 'screens', `${name}.html`)).forEach((entry) => localRefs.push(entry));
}
for (const name of readdirSync(join(root, 'shared')).filter((file) => /\.(?:js|css)$/i.test(file))) {
  const filePath = join(root, 'shared', name);
  externalUrls.push(...scanOutboundReferences(filePath, readFileSync(filePath, 'utf8')));
}

assert.equal(
  externalUrls.length,
  0,
  `External URLs are not allowed in the integrated demo:\n${externalUrls.map((item) => `- ${item}`).join('\n')}`,
);

const qrConsumers = ['code.html', 'r2.html'].map((file) => join(root, 'screens', file));
for (const filePath of qrConsumers) {
  const html = readFileSync(filePath, 'utf8');
  assert.match(html, /\.\.\/assets\/demo-qr\.svg/, `${filePath} should use demo QR asset`);
}

for (const name of PC) {
  const filePath = join(root, 'screens', `${name}.html`);
  const html = readFileSync(filePath, 'utf8');
  const bodyTag = getOpeningBodyTag(html, `${name}.html`);
  const pageKindMatches = bodyTag.match(/\bdata-page-kind="pc"/g) ?? [];
  assert.match(bodyTag, BODY_TAG_PATTERN, `${name}.html should expose a real opening body tag`);
  assert.equal(pageKindMatches.length, 1, `${name}.html body tag should include exactly one data-page-kind="pc" marker`);
  assert.doesNotMatch(html, /prototype-shell\.(css|js)/, `${name}.html should not load prototype shell assets`);
  assert.doesNotMatch(html, /\bapp-shell\b/, `${name}.html should not use app shell markup`);
  assert.doesNotMatch(html, /is-desktop-stage/, `${name}.html should not use desktop-stage shell marker`);
}

console.log(`PASS 20 mobile pages`);
console.log(`PASS 10 PC pages`);
console.log(`PASS index mobile/pc grouping`);
console.log(`PASS local QR`);
console.log(`PASS no missing local href/src (${localRefs.length} refs checked)`);
console.log('PASS broken local links 0');
console.log('PASS external URLs 0');
