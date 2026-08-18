import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const [designSystem, pageShell, businessCss, opsShell, dashboardHtml] = await Promise.all([
  readFile(path.join(canvasDirectory, 'design-system.css'), 'utf8'),
  readFile(path.join(canvasDirectory, 'page-shell.js'), 'utf8'),
  readFile(path.join(canvasDirectory, 'business-pages.css'), 'utf8'),
  readFile(path.join(canvasDirectory, 'ops-shell.js'), 'utf8'),
  readFile(path.join(canvasDirectory, 'pages', 'pc-dashboard-01.html'), 'utf8'),
]);
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const mediaBody = (source, width) => {
  const start = source.indexOf(`@media (max-width: ${width}px)`);
  if (start < 0) return '';
  let depth = 0;
  let opened = false;
  for (let index = start; index < source.length; index += 1) {
    if (source[index] === '{') { depth += 1; opened = true; }
    if (source[index] === '}') {
      depth -= 1;
      if (opened && depth === 0) return source.slice(start, index + 1);
    }
  }
  return '';
};

expect(/\.care-card__row\s*>\s*\*[\s\S]*?min-width\s*:\s*0[\s\S]*?overflow-wrap\s*:\s*anywhere/.test(designSystem), 'Care card-row children must shrink and wrap anywhere');
const design480 = mediaBody(designSystem, 480);
expect(/\.care-kpi-grid\s*\{[^}]*grid-template-columns\s*:\s*1fr/.test(design480), 'Care KPI grid must stack at <=480px');
expect(/\.care-tabs\s*\{[^}]*grid-template-columns\s*:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/.test(designSystem), 'Four-tab grid tracks must be shrinkable');

const page820 = mediaBody(pageShell, 820);
const page480 = mediaBody(pageShell, 480);
expect(/\.page-workbench[^}]*min-width\s*:\s*0/.test(page820), 'Mobile page workbench must have min-width:0');
expect(/\.page-device-stage[^}]*min-width\s*:\s*0/.test(page820), 'Mobile device stage must have min-width:0');
expect(/\.page-device[^}]*max-width\s*:\s*100%/.test(page820), 'Mobile device must not exceed the viewport');
expect(/\.screen-intro__row[^}]*flex-wrap\s*:\s*wrap/.test(page820), 'Mobile screen intro must wrap');
expect(/\.page-lab__topbar[^}]*padding-right\s*:\s*calc\(64px\s*\+\s*var\(--space-6\)\)/.test(page820), 'Mobile topbar must reserve the member-code safe area');
expect(/\.page-device-stage\s*>\s*\.care-member-code[^}]*top\s*:\s*var\(--space-2\)[^}]*bottom\s*:\s*auto/.test(page820), 'Mobile member code must use the topbar safe area instead of overlaying content actions');
expect(/\.points-ledger[^}]*grid-template-columns\s*:\s*1fr/.test(page480), 'Mobile points grid must stack at <=480px');
expect(/\.state-view[^}]*min-width\s*:\s*0/.test(page820), 'Mobile state views must shrink');

const business820 = mediaBody(businessCss, 820);
const business600 = mediaBody(businessCss, 600);
expect(/\.ops-metrics[^}]*grid-template-columns\s*:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(business820), 'Ops metrics must reduce to two columns at <=820px');
expect(/\.ops-metrics[^}]*grid-template-columns\s*:\s*1fr/.test(business600), 'Ops metrics must stack at <=600px');
expect(/\.ops-page[^}]*min-width\s*:\s*0[^}]*max-width\s*:\s*100%/.test(business820), 'Ops page must be shrinkable at <=820px');
expect(/\.ops-table[^}]*min-width\s*:\s*0[^}]*table-layout\s*:\s*fixed/.test(business600), 'Ops table must drop desktop minimum width at <=600px');
expect(!/\.ops-table\s*\{[^}]*min-width\s*:\s*720px/.test(businessCss), 'Ops table must not retain a fixed 720px mobile minimum');
expect(/\.ops-actions\s+\.care-button[^}]*min-width\s*:\s*0/.test(business600), 'Narrow ops actions must be allowed to shrink');

const ops820 = mediaBody(opsShell, 820);
const ops600 = mediaBody(opsShell, 600);
expect(/\.ops-shell[^}]*min-width\s*:\s*0[^}]*max-width\s*:\s*100%/.test(ops820), 'Ops shell must be shrinkable at <=820px');
expect(/\.ops-workbench[^}]*min-width\s*:\s*0[^}]*grid-template-columns\s*:\s*1fr/.test(ops820), 'Ops workbench must be a shrinkable single column at <=820px');
expect(/\.ops-nav[^}]*grid-template-columns\s*:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/.test(ops600), 'Ops navigation must use three shrinkable columns at <=600px');
expect(!/white-space\s*:\s*nowrap/.test(ops600), 'Narrow ops navigation must allow labels to wrap');
expect(/\.ops-evidence[^}]*grid-template-columns\s*:\s*1fr/.test(ops600), 'Ops evidence must stack at <=600px');

const business1440 = mediaBody(businessCss, 1440);
const business1024 = mediaBody(businessCss, 1024);
expect(/\.ops-dashboard-pc\s*\{[^}]*min-width\s*:\s*0[^}]*max-width\s*:\s*100%/.test(businessCss), 'Canonical PC dashboard root must be shrinkable');
expect(/\.ops-kpi-strip\s*\{[^}]*grid-template-columns\s*:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/.test(businessCss), 'PC dashboard must present five KPI cards at desktop');
expect(/\.ops-funnel\s*\{[^}]*min-width\s*:\s*0/.test(businessCss), 'Funnel region must be shrinkable');
expect(/\.ops-hierarchy-table\s*\{[^}]*min-width\s*:\s*0/.test(businessCss), 'Hierarchy region must be shrinkable');
expect(/\.ops-report-center\s*\{[^}]*min-width\s*:\s*0/.test(businessCss), 'Report centre must be shrinkable');
expect(/\.ops-dashboard-pc\s+\.ops-page-header[^}]*align-items\s*:\s*center/.test(businessCss), 'PC dashboard must use a compact top action row');
expect(/\.ops-dashboard-pc\s+\.business-grid[^}]*grid-template-columns\s*:\s*minmax\(0,\s*1\.35fr\)\s+minmax\(0,\s*\.65fr\)/.test(businessCss), 'PC dashboard must use a two-column analytical region');
expect(/\.ops-kpi-strip[^}]*grid-template-columns\s*:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/.test(business1440), 'KPI strip must preserve five columns at the exact 1440px desktop target');
expect(!/\.ops-kpi-strip[^}]*grid-template-columns\s*:\s*repeat\(3,/.test(business1440), 'KPI strip must not reduce to three columns at 1440px');
expect(dashboardHtml.indexOf('data-dashboard-module="kpi-strip"') < dashboardHtml.indexOf('data-dashboard-state-evidence'), 'KPI strip must precede the secondary state-evidence panel');
expect(/\.ops-dashboard-pc\s+\.business-grid[^}]*grid-template-columns\s*:\s*1fr/.test(business1024), 'Analytical region must stack at <=1024px');
expect(/\.ops-kpi-strip[^}]*grid-template-columns\s*:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(business820), 'KPI strip must reduce to two columns at <=820px');
expect(/\.ops-dashboard-pc\s+\.ops-table-wrap[^}]*overflow-x\s*:\s*auto/.test(business600), 'Narrow dashboard tables must remain usable via horizontal scroll');
expect(/\.ops-kpi-strip[^}]*grid-template-columns\s*:\s*1fr/.test(business600), 'KPI strip must stack at <=600px');
expect(/\.ops-shell\s*\{[^}]*grid-template-columns\s*:\s*(?:22[0-9]|23[0-9]|240)px\s+minmax\(0,\s*1fr\)/.test(opsShell), 'Desktop shell must use a 220–240px dark navigation column');
expect(mediaBody(opsShell, 1440) !== '', 'Ops shell must define a <=1440px breakpoint');
expect(mediaBody(opsShell, 1024) !== '', 'Ops shell must define a <=1024px breakpoint');
expect(!/定期推送|订阅推送|Phase 2 锁定/.test(`${dashboardHtml}\n${opsShell}`), 'Dashboard page and shell must not contain forbidden push or Phase 2 copy');
expect(!/care-tabs|care-member-code/.test(dashboardHtml), 'PC dashboard must not reuse mobile Care tabs or member-code UI');
expect(/class=["'][^"']*ops-dashboard-pc/.test(dashboardHtml), 'Dashboard must opt into the canonical PC visual system');

if (failures.length) {
  console.error(`FAIL responsive contract (${failures.length} issues):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('PASS shrinkable card rows; PASS narrow KPI/points grids; PASS exact 1440 five-KPI gate; PASS 1024/820/600 ops responsiveness');
  console.log('PASS canonical PC dashboard visual and forbidden-copy guardrails');
}
