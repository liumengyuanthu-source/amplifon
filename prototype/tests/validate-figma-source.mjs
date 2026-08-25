import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assetsDirectory = join(root, 'assets', 'figma-section1');
const userReferenceFile = join(root, '..', 'docs', 'superpowers', 'specs', 'assets', 'store-appointment-entry-target.png');
const sourceMapFile = join(assetsDirectory, 'source-map.json');
const themeFile = join(root, 'shared', 'figma-section1.css');
const manifestFile = join(root, 'shared', 'page-manifest.js');
const homeFile = join(root, 'screens', 'home.html');
const requiredTokens = {
  '--figma-brand': '#C8192E',
  '--figma-action': '#D32F2F',
  '--figma-text': '#1C1B1B',
  '--figma-muted': '#9A9A9A',
  '--figma-rose': '#FFF1F2',
  '--figma-border': '#EAE9E8',
  '--figma-success': '#1E855C',
  '--figma-gold': '#B87010',
};
const expectedAssets = [
  ['amplifon-logo.png', 'home1', '2801:24', 'fafb7562-5e2c-4e7c-9f48-4f239be425af'],
  ['home-service-hero.png', 'home1', '2801:24', 'b2ebd10f-1a69-403b-803e-f8eee336b8bd'],
  ['benefits-gift.png', 'benefits', '2813:3301', 'f966ef1c-6f47-4f7a-980c-1c72928b2d99'],
  ['member-avatar.png', 'me', '2815:4562', '01d2e167-68db-473d-ae91-fece1a57dfa2'],
  ['store-map.svg', 'stores', '2827:1315', '1c278652-0833-4d11-8ce9-80ab38f2481f'],
  ['mall-drybox.png', 'mall', '2829:2993', '5023e82e-c2be-4b87-ac55-5feb7d02b26d'],
  ['product-card.png', 'products', '2835:4070', '063cd411-cb12-451c-9877-c990c56745d6'],
  ['product-device.png', 'product-detail', '2835:4633', '781303a3-2167-4cf9-8210-b993df64be05'],
  ['referral-sound-art.svg', 'referral-home', '2835:4904', 'fb08e6d6-504c-4164-94e9-59bb28c1ae47'],
];
const expectedSourceLevels = {
  'home.html': ['2801:24', 'node-context'],
  'service.html': ['2807:2374', 'node-context'],
  'code.html': ['2807:2957', 'node-context'],
  'benefits.html': ['2813:3301', 'node-context'],
  'me.html': ['2815:4562', 'node-context'],
  'points.html': ['2827:762', 'node-context'],
  'hearing-test.html': ['2827:96', 'node-context'],
  'stores.html': ['2827:1315', 'node-context'],
  'appointment.html': ['user-reference:store-appointment-entry-target', 'user-reference'],
  'store-detail.html': ['2827:2019', 'node-context'],
  'mall.html': ['2829:2993', 'node-context'],
  'mall-product.html': ['2829:2523', 'node-context'],
  'mall-confirm.html': ['2831:3375', 'node-context'],
  'mall-address.html': ['2831:3704', 'section-overview'],
  'products.html': ['2835:4070', 'node-context'],
  'product-detail.html': ['2835:4633', 'node-context'],
  'r1.html': ['2835:4904', 'node-context'],
  'r2.html': ['2838:5624', 'section-overview'],
  'r3.html': ['2844:86', 'section-overview'],
  'r4.html': ['user-reference:0824-referral-progress', 'user-reference'],
  'dashboard.html': ['2851:1961', 'section-overview'],
  'dashboard_store.html': ['2851:2695', 'section-overview'],
  'analytics.html': ['user-reference:we-analysis', 'user-reference'],
  'members.html': ['pc-redesign:members', 'approved-brief'],
  'ambassadors.html': ['pc-redesign:superseded', 'approved-brief'],
  'rewards.html': ['pc-redesign:rewards', 'approved-brief'],
  'reports.html': ['pc-redesign:reports', 'approved-brief'],
};

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

assert.ok(existsSync(sourceMapFile), 'Figma source map should exist');
assert.ok(existsSync(themeFile), 'Figma Section 1 theme should exist');

const sourceMap = JSON.parse(readFileSync(sourceMapFile, 'utf8'));
const css = readFileSync(themeFile, 'utf8');
const homeHtml = readFileSync(homeFile, 'utf8');
assert.equal(sourceMap.figmaFile, '0wftIrol23XE2l6vcpYQok');
assert.equal(sourceMap.sectionNode, '2813:4527');
assert.equal(sourceMap.assets.length, 9);
assert.deepEqual(sourceMap.userReferences, [{ path: 'docs/superpowers/specs/assets/store-appointment-entry-target.png', sha256: sha256(userReferenceFile) }]);
assert.doesNotMatch(JSON.stringify(sourceMap), /https?:|figmausercontent|X-Amz-/i);

for (const [name, page, nodeId, sourceUuid] of expectedAssets) {
  const asset = sourceMap.assets.find((entry) => entry.file === name);
  assert.deepEqual(
    { file: asset?.file, page: asset?.page, nodeId: asset?.nodeId, sourceUuid: asset?.sourceUuid },
    { file: name, page, nodeId, sourceUuid },
    `${name} traceability`,
  );
  const localFile = join(assetsDirectory, name);
  assert.ok(existsSync(localFile), `${name} should be copied locally`);
  assert.equal(asset.sha256, sha256(localFile), `${name} SHA-256 should match its local asset`);
}

for (const [name, value] of Object.entries(requiredTokens)) {
  assert.match(css, new RegExp(`${name}:\\s*${value}`, 'i'), `${name} design token`);
}
assert.match(css, /\.f-card\s*\{[^}]*border:1px solid var\(--figma-border\)[^}]*border-radius:var\(--figma-card-radius\)[^}]*background:#fff[^}]*\}/, 'card primitive');
assert.match(css, /\.f-button\s*\{[^}]*min-height:var\(--figma-control-min\)[^}]*border-radius:9999px[^}]*font:700 15px\/1\.2 inherit[^}]*\}/, 'button primitive');

const context = { window: {}, globalThis: {} };
context.window.window = context.window;
context.globalThis = context.window;
vm.runInNewContext(readFileSync(manifestFile, 'utf8'), context, { filename: manifestFile });
const manifest = context.window.AMPLIFON_PAGE_MANIFEST;
for (const entry of manifest) {
  assert.ok(entry.figmaNode, `${entry.file} should have a Figma node`);
  assert.ok(entry.sourceLevel, `${entry.file} should have a source level`);
  const expected = expectedSourceLevels[entry.file];
  if (expected) assert.deepEqual([entry.figmaNode, entry.sourceLevel], expected, `${entry.file} Figma metadata`);
  if (entry.kind === 'pc' && !expected) assert.equal(entry.sourceLevel, 'existing-verified', `${entry.file} existing PC source level`);
}
assert.equal(manifest.filter((entry) => entry.sourceLevel === 'node-context').length, 15, '15 full-context mobile frames');
assert.equal(manifest.filter((entry) => entry.sourceLevel === 'section-overview').length, 5, 'three mobile and two dashboard overview frames');
assert.equal(manifest.filter((entry) => entry.sourceLevel === 'existing-verified').length, 3, 'three retained existing PC pages');
assert.equal(manifest.filter((entry) => entry.sourceLevel === 'approved-brief').length, 4, 'four approved PC redesign pages');
assert.equal(manifest.filter((entry) => entry.sourceLevel === 'user-reference').length, 3, 'three user-reference frames');
assert.deepEqual(sourceMap.excludedFrames, [{ page: '首页-2', nodeId: '2807:1892', reason: 'stale appointment frame conflicts with Phase 1 scope' }]);
assert.doesNotMatch(homeHtml, /首页-2|下一次预约|预约时间/);

console.log('PASS 9 semantic assets');
console.log('PASS 8 design tokens');
console.log('PASS 15 full-context mobile frames');
console.log('PASS stale appointment frame excluded');
