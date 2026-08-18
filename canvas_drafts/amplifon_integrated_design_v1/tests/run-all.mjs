import { spawnSync } from 'node:child_process';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const artifactPath = path.join(canvasDirectory, 'artifacts', 'validation-output.txt');
const staticValidators = [
  'validate-files.mjs',
  'validate-traceability.mjs',
  'validate-care-ui.mjs',
  'validate-responsive.mjs',
  'validate-canvas.mjs',
  'validate-development-delivery-layer.mjs',
  'validate-reference-boards.mjs',
  'validate-page-contract.mjs',
  'validate-states.mjs',
  'validate-business-pages.mjs',
  'validate-phase-boundary.mjs',
  'validate-history-links.mjs',
  'validate-dashboard-contract.mjs',
  'validate-journey-scenario-completeness.mjs',
];
const runtimeValidators = [
  'validate-dashboard-runtime.mjs',
];
const output = [];
const failures = [];
const line = (value = '') => {
  output.push(value);
  console.log(value);
};

async function readable(filePath) {
  try {
    await access(filePath, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

async function collectHtmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectHtmlFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.html') ? [fullPath] : [];
  }));
  return nested.flat();
}

async function auditLocalLinks() {
  const broken = [];
  for (const htmlPath of await collectHtmlFiles(canvasDirectory)) {
    const html = await readFile(htmlPath, 'utf8');
    for (const match of html.matchAll(/\b(?:href|src)=(['"])(.*?)\1/gi)) {
      const target = match[2].trim();
      if (!target || target.startsWith('#') || /^(?:https?:|data:|mailto:|tel:|javascript:|blob:)/i.test(target)) continue;
      const localPart = target.split(/[?#]/, 1)[0];
      if (!localPart) continue;
      const resolved = path.resolve(path.dirname(htmlPath), localPart);
      if (resolved === artifactPath) continue; // Generated atomically after the suite passes.
      if (!await readable(resolved)) broken.push(`${path.relative(canvasDirectory, htmlPath)} -> ${target}`);
    }
  }
  return broken;
}

async function loadTraceability() {
  const source = await readFile(path.join(canvasDirectory, 'traceability-data.js'), 'utf8');
  const sandbox = { window: {}, globalThis: {} };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'traceability-data.js' });
  return sandbox.window.AMPLIFON_TRACEABILITY;
}

async function auditPhaseBoundary(data) {
  const issues = [];
  const phase2Ids = new Set(data.screens.filter((screen) => screen.phase === 'Phase 2').map((screen) => screen.screenId));
  for (const chain of Object.values(data.chains)) {
    for (const screenId of chain.screens ?? []) {
      if (phase2Ids.has(screenId)) issues.push(`${chain.chainId} includes ${screenId}`);
    }
  }
  for (const screen of data.screens.filter((item) => item.phase === 'Phase 1' || item.phase === 'Conditional')) {
    const html = await readFile(path.join(canvasDirectory, screen.htmlPath), 'utf8');
    const links = [...html.matchAll(/\b(?:href|src)=(['"])(.*?)\1/gi)].map((match) => match[2]);
    for (const target of links) {
      if (/(?:^|\/)p2-(?:appointment|family)-\d+\.html(?:[?#].*)?$/i.test(target)) issues.push(`${screen.screenId} links ${target}`);
    }
  }
  return issues;
}

function requireDocument(html, label, checks) {
  if (!html) {
    failures.push(`missing ${label}`);
    return;
  }
  for (const [needle, description] of checks) {
    if (!html.includes(needle)) failures.push(`${label} missing ${description}`);
  }
}

line('AMPLIFON INTEGRATED DESIGN — STATIC VALIDATION');
line(`Generated: ${new Date().toISOString()}`);
line('');

for (const validator of staticValidators) {
  const validatorPath = path.join(testDirectory, validator);
  const result = spawnSync(process.execPath, [validatorPath], { cwd: canvasDirectory, encoding: 'utf8' });
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  line(`${result.status === 0 ? 'PASS' : 'FAIL'} ${validator}`);
  if (stdout) stdout.split('\n').forEach((entry) => line(`  ${entry}`));
  if (stderr) stderr.split('\n').forEach((entry) => line(`  ${entry}`));
  if (result.status !== 0) failures.push(`${validator} exited ${result.status ?? 'without status'}`);
}

line('');
line('DASHBOARD RUNTIME EVIDENCE');
for (const validator of runtimeValidators) {
  const validatorPath = path.join(testDirectory, validator);
  const result = spawnSync(process.execPath, [validatorPath], { cwd: canvasDirectory, encoding: 'utf8' });
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  line(`${result.status === 0 ? 'PASS' : 'FAIL'} ${validator}`);
  if (stdout) stdout.split('\n').forEach((entry) => line(`  ${entry}`));
  if (stderr) stderr.split('\n').forEach((entry) => line(`  ${entry}`));
  if (result.status !== 0) failures.push(`${validator} exited ${result.status ?? 'without status'}`);
}

const data = await loadTraceability();
const { sourceManifest } = await import(pathToFileURL(path.join(canvasDirectory, 'references', 'source-manifest.js')).href);
const phase1Count = data.screens.filter((screen) => screen.phase === 'Phase 1' || screen.phase === 'Conditional').length;
const phase2Count = data.screens.filter((screen) => screen.phase === 'Phase 2').length;
const stateCount = data.screens.reduce((sum, screen) => sum + screen.states.length, 0);
const criteriaMappingCount = data.screens.reduce((sum, screen) => sum + screen.criteria.length, 0);
const kimiCount = sourceManifest.filter((source) => source.type === 'kimi-page').length;
const inspirationCount = sourceManifest.filter((source) => source.type === 'inspiration').length;
const brokenLinks = await auditLocalLinks();
const phaseBoundaryIssues = await auditPhaseBoundary(data);

const expectedCounts = [
  [data.screens.length, 34, 'canonical screens'],
  [phase1Count, 27, 'Phase 1/Conditional screens'],
  [phase2Count, 7, 'Phase 2 reference screens'],
  [kimiCount, 18, 'Kimi sources'],
  [inspirationCount, 4, 'inspiration sources'],
  [sourceManifest.length, 32, 'total sources'],
];
for (const [actual, expected, label] of expectedCounts) {
  if (actual !== expected) failures.push(`${label}: expected ${expected}, found ${actual}`);
}
if (brokenLinks.length) failures.push(`${brokenLinks.length} broken local link(s): ${brokenLinks.join('; ')}`);
if (phaseBoundaryIssues.length) failures.push(`${phaseBoundaryIssues.length} Phase boundary issue(s): ${phaseBoundaryIssues.join('; ')}`);

const readOptional = async (filePath) => readFile(filePath, 'utf8').catch(() => '');
const readme = await readOptional(path.join(canvasDirectory, 'README.md'));
const report = await readOptional(path.join(canvasDirectory, 'verification-report.html'));
requireDocument(readme, 'README.md', [
  ['file://', 'direct-open instructions'],
  ['新增页面', 'page extension workflow'],
  ['新增状态', 'state extension workflow'],
  ['新增 Criteria', 'Criteria extension workflow'],
  ['待确认', 'assumption boundary'],
  ['PC-DASHBOARD-01', 'canonical dashboard identifier'],
  ['HQ/STORE', 'HQ and STORE dashboard views'],
  ['GLOBAL → REGION → AREA → CITY → STORE', 'dashboard hierarchy'],
  ['STORE-LEAF', 'store leaf no-drill rule'],
  ['本月发起邀请', 'dashboard KPI labels'],
  ['allowedScopes', 'STORE-only dashboard permission input'],
  ['1440×900', 'exact desktop dashboard gate'],
  ['月度经营报告生成', 'monthly report capability'],
  ['Excel', 'Excel export capability'],
  ['Q-OPS-01', 'dashboard criteria'],
  ['Q-OPS-08', 'dashboard criteria range'],
]);
requireDocument(report, 'verification-report.html', [
  ['34 个 Canonical Screen', 'canonical-screen count'],
  ['27 个 Phase 1/Conditional', 'Phase 1/Conditional count'],
  ['7 个 Phase 2', 'Phase 2 count'],
  ['32 个来源', 'source count'],
  ['CHAIN-01', 'trace chain 1'],
  ['CHAIN-02', 'trace chain 2'],
  ['CHAIN-03', 'trace chain 3'],
  ['CHAIN-04', 'trace chain 4'],
  ['视觉巡检', 'visual inspection section'],
  ['已知未决项', 'known-unknowns section'],
  ['PC-DASHBOARD-01', 'canonical dashboard identifier'],
  ['HQ/STORE', 'HQ and STORE dashboard views'],
  ['GLOBAL → REGION → AREA → CITY → STORE', 'dashboard hierarchy'],
  ['STORE-LEAF', 'store leaf no-drill rule'],
  ['本月发起邀请', 'dashboard KPI labels'],
  ['allowedScopes', 'STORE-only dashboard permission input'],
  ['1440×900', 'exact desktop dashboard gate'],
  ['月度经营报告生成', 'monthly report capability'],
  ['Excel', 'Excel export capability'],
  ['Q-OPS-01', 'dashboard criteria'],
  ['Q-OPS-08', 'dashboard criteria range'],
  ['dashboard runtime', 'dashboard runtime evidence'],
]);

line('');
line('STATIC COMPLETENESS');
line(`Canonical screens: ${data.screens.length}`);
line(`Phase 1/Conditional: ${phase1Count}`);
line(`Phase 2 references: ${phase2Count}`);
line(`Canonical states: ${stateCount}`);
line(`Criteria mappings: ${criteriaMappingCount}`);
line(`Kimi sources: ${kimiCount}`);
line(`Inspiration sources: ${inspirationCount}`);
line(`Total sources: ${sourceManifest.length}`);
line(`Broken local links: ${brokenLinks.length}`);
line(`Phase boundary issues: ${phaseBoundaryIssues.length}`);

if (failures.length) {
  line('');
  line(`FAIL integrated validation (${failures.length} issue${failures.length === 1 ? '' : 's'})`);
  failures.forEach((failure) => line(`- ${failure}`));
  process.exitCode = 1;
} else {
  line('');
  line('PASS all static validators; PASS completeness counts; PASS no broken local links; PASS Phase boundary');
}
// Always refresh the evidence artifact, including a failing run. The process exit
// status remains authoritative; this prevents a stale green artifact after RED.
await writeFile(artifactPath, `${output.join('\n')}\n`, 'utf8');
