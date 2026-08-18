import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const referencesDirectory = path.join(canvasDirectory, 'references');
const mapPath = path.join(referencesDirectory, 'kimi-source-map.html');
const boardPath = path.join(referencesDirectory, 'inspiration-board.html');
const indexPath = path.join(canvasDirectory, 'index.html');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const read = async (filePath) => readFile(filePath, 'utf8').catch((error) => {
  failures.push(`cannot read ${path.relative(canvasDirectory, filePath)}: ${error.message}`);
  return '';
});

const kimiRows = [
  ['KIMI-01', 'MP-HOME-01', 'Adapt'], ['KIMI-02', 'MP-SERVICE-01', 'Adapt'],
  ['KIMI-03', 'MP-MEMBER-CODE-01', 'Adapt'], ['KIMI-04', 'MP-BENEFITS-01', 'Adapt'],
  ['KIMI-05', 'MP-POINTS-01', 'Adapt'], ['KIMI-06', 'PC-DASHBOARD-01', 'Adapt'],
  ['KIMI-07', 'MP-MY-01', 'Adapt'], ['KIMI-08', 'P2-APPOINTMENT-01', 'Reference'],
  ['KIMI-09', 'P2-APPOINTMENT-02', 'Reference'], ['KIMI-10', 'P2-APPOINTMENT-03', 'Reference'],
  ['KIMI-11', 'P2-APPOINTMENT-04', 'Reference'], ['KIMI-12', 'P2-FAMILY-01', 'Reference'],
  ['KIMI-13', 'P2-FAMILY-02', 'Reference'], ['KIMI-14', 'P2-FAMILY-03', 'Reference'],
  ['KIMI-15', 'MP-REFERRAL-01', 'Adapt'], ['KIMI-16', 'MP-REFERRAL-02', 'Adapt'],
  ['KIMI-17', 'MP-REFERRAL-03', 'Adapt'], ['KIMI-18', 'MP-REFERRAL-04', 'Adapt'],
];
const mapHtml = await read(mapPath);
const boardHtml = await read(boardPath);
const indexHtml = await read(indexPath);
const criteriaPanelHtml = await read(path.join(canvasDirectory, 'criteria-panel.js'));

const tableBody = mapHtml.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? '';
const rowBlocks = tableBody.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? [];
expect(rowBlocks.length === 18, `expected exactly 18 Kimi table rows, received ${rowBlocks.length}`);
for (const [sourceId, canonicalId, conclusion] of kimiRows) {
  const row = rowBlocks.find((block) => block.includes(sourceId));
  expect(Boolean(row), `missing Kimi row ${sourceId}`);
  if (!row) continue;
  expect(row.includes(canonicalId), `${sourceId} must map to ${canonicalId}`);
  expect(row.includes(`id="${sourceId}"`), `${sourceId} row must expose a stable anchor`);
  const decisions = [...row.matchAll(/<span class="decision">(Adopt|Adapt|Reference|Reject)<\/span>/g)].map((match) => match[1]);
  expect(decisions.length === 1 && decisions[0] === conclusion, `${sourceId} must have exactly one conclusion (${conclusion})`);
  expect(/href=["']kimi-pages\/pages\/[a-z0-9]+\.html["']/i.test(row), `${sourceId} must link with a relative Kimi page path`);
}
for (const phrase of ['Kimi 首页预约 CTA', 'Reject for Phase 1', '中央会员码', '浮动行动', '11–13px', '预约/家庭页', 'Reference only']) {
  expect(mapHtml.includes(phrase), `missing visible conflict annotation: ${phrase}`);
}

const images = [
  'assets/inspiration-01-doctor-card.jpg', 'assets/inspiration-02-report-cards.jpg',
  'assets/inspiration-03-scheduling.jpg', 'assets/inspiration-04-soft-medical.jpg',
];
expect(/grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(boardHtml), 'inspiration board must use a 2x2 grid');
for (const image of images) {
  expect(boardHtml.includes(`src="${image}"`), `missing relative board image ${image}`);
  try { await access(path.join(referencesDirectory, image), constants.R_OK); } catch { failures.push(`inspiration image is not readable: ${image}`); }
}
for (const referenceId of ['REF-MED-01', 'REF-MED-02', 'REF-MED-03', 'REF-MED-04']) expect(boardHtml.includes(`id="${referenceId}"`), `${referenceId} card must expose a stable anchor`);
for (const label of ['Borrow', 'Adapt', 'Do not copy', 'Phase implication']) {
  expect((boardHtml.match(new RegExp(`>${label}<`, 'g')) ?? []).length === 4, `expected 4 ${label} annotations`);
}
for (const canonicalId of ['MP-SERVICE-01', 'PC-STORE-01', 'MP-BENEFITS-01', 'PC-DASHBOARD-01', 'P2-APPOINTMENT-03', 'Care UI']) {
  expect(boardHtml.includes(canonicalId), `inspiration board missing canonical mapping ${canonicalId}`);
}

for (const relativePath of ['references/kimi-source-map.html', 'references/inspiration-board.html']) {
  expect(indexHtml.includes(`href="${relativePath}"`), `index must link to ${relativePath}`);
  expect(criteriaPanelHtml.includes(relativePath), `screen detail reverse lookup must link to ${relativePath}`);
}
expect(!/https?:\/\//.test(`${mapHtml}\n${boardHtml}`), 'reference boards must not use external URLs');
const sandbox = { window: {} };
const vm = await import('node:vm');
vm.createContext(sandbox);
vm.runInContext(await readFile(path.join(canvasDirectory, 'traceability-data.js'), 'utf8'), sandbox);
vm.runInContext(await readFile(path.join(referencesDirectory, 'source-index.js'), 'utf8'), sandbox);
expect(criteriaPanelHtml.includes("const isKimiSource = screen.source.sourceId.startsWith('KIMI-');"), 'criteria panel must branch Kimi source links by source type');
expect(criteriaPanelHtml.includes('const sourceHref = isKimiSource ? `references/kimi-source-map.html#${screen.source.sourceId}` : sourcePaths[screen.source.sourceId];'), 'criteria panel must use source index for non-Kimi source links');
for (const screen of sandbox.window.AMPLIFON_TRACEABILITY.screens) {
  if (screen.source.sourceId.startsWith('KIMI-')) {
    expect(mapHtml.includes(`id="${screen.source.sourceId}"`), `${screen.screenId} source anchor missing: ${screen.source.sourceId}`);
  } else {
    const localSourcePath = sandbox.window.AMPLIFON_SOURCE_PATHS?.[screen.source.sourceId];
    expect(typeof localSourcePath === 'string' && !localSourcePath.includes('#'), `${screen.screenId} must resolve its non-Kimi source to a direct relative local path`);
  }
  expect(Array.isArray(screen.visualReferences) && screen.visualReferences.length, `${screen.screenId} must declare visualReferences`);
  for (const referenceId of screen.visualReferences ?? []) expect(boardHtml.includes(`id="${referenceId}"`), `${screen.screenId} visual reference anchor missing: ${referenceId}`);
}

if (failures.length) {
  console.error(`FAIL reference boards validation (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS 18 Kimi conclusions and mappings; PASS 2x2 inspiration annotations; PASS relative board links');
}
