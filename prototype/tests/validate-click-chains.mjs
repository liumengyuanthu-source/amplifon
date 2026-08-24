import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const screensRoot = join(root, 'screens');
const pageFiles = [
  'home.html',
  'service.html',
  'code.html',
  'benefits.html',
  'me.html',
  'points.html',
  'hearing-test.html',
  'stores.html',
  'appointment.html',
  'store-detail.html',
  'mall.html',
  'mall-product.html',
  'mall-confirm.html',
  'mall-address.html',
  'products.html',
  'product-detail.html',
  'r1.html',
  'r2.html',
  'r3.html',
  'r4.html',
];

const requiredEdges = [
  ['home.html', 'service.html'],
  ['home.html', 'stores.html'],
  ['home.html', 'r1.html'],
  ['home.html', 'points.html'],
  ['benefits.html', 'points.html'],
  ['points.html', 'mall.html'],
  ['service.html', 'hearing-test.html'],
  ['service.html', 'stores.html'],
  ['me.html', 'hearing-test.html'],
  ['r1.html', 'r2.html'],
  ['me.html', 'r4.html'],
  ['r3.html', 'stores.html'],
  ['mall.html', 'mall-product.html'],
  ['mall-product.html', 'mall-confirm.html'],
  ['mall-confirm.html', 'mall-address.html'],
  ['mall-confirm.html', 'me.html'],
  ['stores.html', 'store-detail.html'],
  ['products.html', 'product-detail.html'],
  ['product-detail.html', 'store-detail.html'],
];

function parseAttrs(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/\s([\w:-]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g)) {
    const [, name, rawValue = ''] = match;
    attrs[name] = rawValue.replace(/^["']|["']$/g, '');
  }
  return attrs;
}

function targetPage(fromFile, ref) {
  if (!ref || ref.startsWith('#') || ref.startsWith('javascript:') || /^[a-z]+:/i.test(ref)) {
    return null;
  }

  const cleanRef = ref.split('#')[0].split('?')[0];
  if (!cleanRef.endsWith('.html')) return null;

  const resolved = normalize(join(dirname(join(screensRoot, fromFile)), cleanRef));
  if (!resolved.startsWith(screensRoot) || !existsSync(resolved)) return null;
  return basename(resolved);
}

function buildGraph() {
  const graph = Object.fromEntries(pageFiles.map((file) => [file, new Set()]));

  for (const file of pageFiles) {
    const html = readFileSync(join(screensRoot, file), 'utf8');
    for (const tag of html.matchAll(/<([a-z][\w:-]*)\b[^>]*>/gi)) {
      const attrs = parseAttrs(tag[0]);
      for (const attrName of ['href', 'data-nav']) {
        const target = targetPage(file, attrs[attrName]);
        if (target) graph[file].add(target);
      }
    }
  }

  return graph;
}

function requiredEdgeFailures(graph) {
  const missing = [];
  for (const [from, to] of requiredEdges) {
    if (!graph[from].has(to)) missing.push(`${from} -> ${to}`);
  }

  return missing.map((edge) => `missing edge: ${edge}`);
}

function qrFallbackFailures(file) {
  const html = readFileSync(join(screensRoot, file), 'utf8');
  const imgTag = Array.from(html.matchAll(/<img\b[^>]*>/gi))
    .map((match) => match[0])
    .find((tag) => parseAttrs(tag).src === '../assets/demo-qr.svg');
  const failures = [];

  if (!imgTag) return [`${file} should render ../assets/demo-qr.svg as an img`];
  const attrs = parseAttrs(imgTag);
  if (!attrs.alt?.trim()) failures.push(`${file} QR image should include readable alt text`);
  if (!/class="[^"]*\basset-fallback\b[^"]*"/.test(html)) failures.push(`${file} should include .asset-fallback`);
  if (!/演示二维码加载失败/.test(html)) failures.push(`${file} QR fallback should explain the demo QR load failure`);
  return failures;
}

const graph = buildGraph();
const storeDetail = readFileSync(join(screensRoot, 'store-detail.html'), 'utf8');
const productDetail = readFileSync(join(screensRoot, 'product-detail.html'), 'utf8');
const referralRuntime = readFileSync(join(root, 'shared', 'referral-demo.js'), 'utf8');
const prototypeRuntime = readFileSync(join(root, 'shared', 'prototype-runtime.js'), 'utf8');
const r3Html = readFileSync(join(screensRoot, 'r3.html'), 'utf8');
const referralPages = ['r1.html', 'r2.html', 'r3.html', 'r4.html']
  .map((file) => [file, readFileSync(join(screensRoot, file), 'utf8')]);
const failures = [
  ...requiredEdgeFailures(graph),
  ...['code.html', 'r2.html'].flatMap((file) => qrFallbackFailures(file)),
];

if (/预约成功|立即预约|创建预约/.test(storeDetail)) {
  failures.push('store-detail.html must not expose appointment creation or success language');
}
if (!storeDetail.includes('本期不新增预约；如需安排服务，请直接联系门店')) {
  failures.push('store-detail.html should disclose the exact appointment boundary');
}
if (!productDetail.includes('建议本月做一次清洁保养')) {
  failures.push('product-detail.html should show the monthly cleaning recommendation');
}
if (!/href="store-detail\.html"/.test(productDetail)) {
  failures.push('product-detail.html maintenance action should link to store-detail.html');
}
for (const channel of ['WECHAT_FRIEND', 'MOMENTS_POSTER', 'SAVE_POSTER', 'COPY_CODE']) {
  if (!referralRuntime.includes(channel)) failures.push(`referral share runtime should expose ${channel}`);
}
if (!referralRuntime.includes('eventName, Object.assign({ localOnly: true }')) failures.push('referral actions should mark analytics as local-only');
if (/(?:navigator\.share|navigator\.clipboard|\.download\s*=|WeixinJSBridge|XMLHttpRequest|\bfetch\s*\()/i.test(referralRuntime)) failures.push('referral runtime must not invoke external share, download, clipboard, or network APIs');
for (const [file, html] of referralPages) {
  if (!html.includes('../shared/referral-demo.js')) failures.push(`${file} should load the shared referral runtime`);
}
if (!readFileSync(join(screensRoot, 'r2.html'), 'utf8').includes('data-poster-name')) failures.push('r2.html should expose the poster display-name boundary');
if (!r3Html.includes('data-referral-phone')) failures.push('r3.html should expose invitee phone-last-four verification');
if (!r3Html.includes('data-referral-bound-state')) failures.push('r3.html should expose the bound invitee state');
if (!r3Html.includes('data-referral-store-entry')) failures.push('r3.html should expose the referral store entry');
if (!/channel === 'WECHAT_FRIEND'[\s\S]*location\.href = 'r3\.html\?invitee=1'/.test(referralRuntime)) failures.push('R2 WECHAT_FRIEND must directly enter the invitee landing');
const referralAppointmentRoute = /if \(action === 'select' && referralContext\.active\)\s*\{\s*location\.href = 'appointment\.html\?flow=referral&store=' \+ encodeURIComponent\(storeId\)\s*\+ '&invitee=' \+ encodeURIComponent\(referralContext\.inviteeLeadId \|\| ''\);/s;
if (!referralAppointmentRoute.test(prototypeRuntime)) failures.push('referral-context store selection should navigate to appointment.html with store and invitee query parameters');
if (graph['r3.html'].has('r4.html')) failures.push('r3.html must not route an INVITEE into member-owned R4 progress');
assert.equal(graph['r3.html'].has('hearing-test.html'), false);
assert.equal(graph['r3.html'].has('stores.html'), true);
assert.match(r3Html, /邀请已接受，下一步选择服务门店/);
if (!readFileSync(join(screensRoot, 'r4.html'), 'utf8').includes('data-referral-progress')) failures.push('r4.html should expose store-driven invitation progress');

assert.equal(
  failures.length,
  0,
  `Click-chain contract violations:\n${failures.map((failure) => `- ${failure}`).join('\n')}`,
);

console.log(`PASS click-chain graph (${requiredEdges.length} required edges)`);
console.log('PASS QR fallback and local-only referral R1–R4 contracts');
