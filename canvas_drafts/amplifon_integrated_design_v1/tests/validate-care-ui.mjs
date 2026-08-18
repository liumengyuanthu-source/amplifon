import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const cssPath = fileURLToPath(new URL('../design-system.css', import.meta.url));
const exactTokens = {
  '--amplifon-red': '#c8102e',
  '--care-bg': '#f7f5f2',
  '--text-main': '#171717',
};
const minimumPxTokens = {
  '--font-body': 18,
  '--font-support': 14,
  '--font-title': 24,
  '--control-height': 48,
  '--touch-target': 60,
  '--device-width': 390,
  '--device-height': 844,
};
const coreClasses = [
  'care-app', 'care-page-header', 'care-eyebrow', 'care-meta', 'care-title', 'care-section-title',
  'care-card', 'care-card__title', 'care-card__body', 'care-card__row',
  'care-button', 'care-tabs', 'care-tab', 'care-pill', 'criteria-badge',
  'care-professional-card', 'care-professional-card__name', 'care-professional-card__details',
  'care-professional-card__row', 'care-store-card', 'care-store-card__name',
  'care-store-card__details', 'care-store-card__row', 'care-kpi-card',
  'care-kpi-card__label', 'care-kpi-card__value', 'care-kpi-card__trend',
  'care-report-card', 'care-report-card__title', 'care-report-card__details',
  'care-report-card__row', 'care-report-card__date', 'care-member-code',
  'care-empty-state', 'care-empty-state__title', 'care-empty-state__message',
  'care-error-state', 'care-error-state__title', 'care-error-state__message',
];

let css;
try {
  css = await readFile(cssPath, 'utf8');
} catch (error) {
  console.error(`FAIL Could not read Care UI stylesheet: ${error.message}`);
  process.exit(1);
}

const failures = [];
for (const [token, expected] of Object.entries(exactTokens)) {
  const match = css.match(new RegExp(`${token}\\s*:\\s*([^;]+);`, 'i'));
  if (!match) failures.push(`missing token ${token}`);
  else if (match[1].trim().toLowerCase() !== expected) {
    failures.push(`${token} must be ${expected}, found ${match[1].trim()}`);
  }
}

for (const [token, minimum] of Object.entries(minimumPxTokens)) {
  const match = css.match(new RegExp(`${token}\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)px\\s*;`, 'i'));
  if (!match) failures.push(`missing px token ${token}`);
  else if (Number(match[1]) < minimum) failures.push(`${token} must be at least ${minimum}px, found ${match[1]}px`);
}

for (const className of coreClasses) {
  const rule = new RegExp(`\\.${className}(?![A-Za-z0-9_-])[^{}]*\\{[^}]*font-size\\s*:\\s*(?:11|12|13)px\\s*;[^}]*\\}`, 'is');
  if (rule.test(css)) failures.push(`forbidden small font in .${className}`);
}

if (!/\.font-scale-125\s*\{[^}]*--care-font-scale\s*:\s*1\.25\s*;/is.test(css)) {
  failures.push('.font-scale-125 must set a 1.25 typography scale');
}
for (const token of ['--font-body', '--font-support', '--font-title', '--font-card', '--font-control', '--font-kpi-value']) {
  const rule = new RegExp(`\\.font-scale-125\\s*\\{[^}]*${token}\\s*:\\s*calc\\([^}]+\\)[^}]*\\}`, 'is');
  if (!rule.test(css)) failures.push(`.font-scale-125 must scale ${token}`);
}

if (failures.length) {
  console.error(`FAIL Care UI validation\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

console.log('PASS Care UI tokens and forbidden-size scan');
