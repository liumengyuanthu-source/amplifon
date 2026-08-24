import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const meHtml = readFileSync(join(root, 'screens', 'me.html'), 'utf8');
const namedInternalNotes = ['保留现有五状态', '合并高频入口', '低频功能归组', '在保与服务', '电话与导航'];
const fallbackModules = [
  'appointments',
  'hearing-record',
  'coupons',
  'profile',
  'privacy',
  'agreement',
];
const memberPrivateModules = [
  'referral-progress',
  'appointments',
  'hearing-record',
  'benefits',
  'mall',
  'points',
  'coupons',
  'profile',
];

function countMatches(source, pattern) {
  return Array.from(source.matchAll(pattern)).length;
}

function getTagStarts(source, className) {
  return Array.from(
    source.matchAll(new RegExp(`<(?:a|div)\\b[^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*>`, 'g')),
    (match) => match.index,
  );
}

function captureModuleSegments(source) {
  const starts = getTagStarts(source, 'module');
  const sectionEndStarts = Array.from(source.matchAll(/<\/section>/g), (match) => match.index);
  return starts.map((start, index) => {
    const nextModuleStart = starts[index + 1] ?? Number.POSITIVE_INFINITY;
    const nextSectionEnd = sectionEndStarts.find((end) => end > start) ?? source.length;
    return source.slice(start, Math.min(nextModuleStart, nextSectionEnd));
  });
}

const moduleSegments = captureModuleSegments(meHtml);
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

check(moduleSegments.length === 12, `me page should expose 12 modules, found ${moduleSegments.length}`);
check(
  countMatches(meHtml, /data-asis-icon=/g) === 17,
  `me page should preserve 17 as-is icons, found ${countMatches(meHtml, /data-asis-icon=/g)}`,
);
check(
  moduleSegments.filter((segment) => /<small\b/.test(segment)).length === 0,
  `module tiles should not contain secondary small captions, found ${
    moduleSegments.filter((segment) => /<small\b/.test(segment)).length
  }`,
);
check(!/data-products-entry\b|data-personal-module="products"/.test(meHtml), 'my products should be removed from the current profile design');
check(/data-store-entry\b[^>]*href="stores\.html"/.test(meHtml), 'stores should expose the stable store entry');
check(/data-hearing-entry\b[^>]*href="hearing-test\.html"/.test(meHtml), 'hearing test should expose the stable hearing entry');
check(/data-display-salutation/.test(meHtml), 'member summary should render the display salutation from state');
check(/data-tier-label/.test(meHtml), 'member summary should render the tier label from state');
check(/data-demo-balance/.test(meHtml), 'member summary should render the points balance from state');
check(
  /<a\b[^>]*data-personal-module="referral-progress"[^>]*data-referral-progress-entry[^>]*data-member-private="referral-progress"[^>]*href="r4\.html"[^>]*>[\s\S]*?我的推荐/.test(meHtml),
  'member profile should expose a persistent member-private referral progress entry',
);
check(
  /<div\b[^>]*class="[^"]*\bsection-title\b[^"]*"[^>]*data-member-private="orders"[^>]*>/.test(meHtml),
  'order heading should be member-private',
);
check(
  /<section\b[^>]*class="[^"]*\border-card\b[^"]*"[^>]*data-member-private="orders"[^>]*>/.test(meHtml),
  'order content should be member-private',
);

for (const moduleName of memberPrivateModules) {
  const segment = moduleSegments.find((candidate) => candidate.includes(`data-personal-module="${moduleName}"`));
  check(segment?.includes('data-member-private'), `${moduleName} should be member-private`);
}

for (const phrase of namedInternalNotes) {
  check(!meHtml.includes(phrase), `me page should remove internal helper copy: ${phrase}`);
}

for (const moduleName of fallbackModules) {
  const matcher = new RegExp(
    `<div\\b[^>]*class="[^"]*\\bmodule\\b[^"]*"[^>]*data-personal-module="${moduleName}"[^>]*data-support-fallback="[^"]+"[^>]*>`,
  );
  check(matcher.test(meHtml), `${moduleName} should declare a support fallback context`);
}

assert.equal(failures.length, 0, `me page experience contract violations:\n${failures.join('\n')}`);

console.log('PASS me page keeps 12 modules');
console.log('PASS me page preserves 17 as-is icons');
console.log('PASS me page removes module secondary captions');
console.log('PASS me page removes named internal helper copy');
console.log('PASS me page annotates six fallback-only modules');
console.log('PASS me page keeps stable business entries and state-driven member fields');
console.log('PASS me page gates order content and eight private modules, including referral progress');
