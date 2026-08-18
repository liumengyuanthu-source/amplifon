import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const indexPath = path.join(canvasDirectory, 'index.html');
const failures = [];
const expect = (condition, message) => {
  if (!condition) failures.push(message);
};

const html = await readFile(indexPath, 'utf8').catch((error) => {
  failures.push(`cannot read index.html: ${error.message}`);
  return '';
});

const laneIds = [
  'lane-decisions',
  'lane-personas',
  'lane-journeys',
  'lane-use-cases',
  'lane-screens',
  'lane-criteria',
  'lane-delivery',
];
const controlIds = [
  'search-filter',
  'phase-filter',
  'persona-filter',
  'journey-filter',
  'use-case-filter',
  'criteria-filter',
  'zoom-out',
  'zoom-in',
  'zoom-reset',
];

for (const id of laneIds) {
  expect(new RegExp(`\\bid=["']${id}["']`).test(html), `missing lane #${id}`);
}
for (const id of controlIds) {
  expect(new RegExp(`\\bid=["']${id}["']`).test(html), `missing control #${id}`);
}

const requiredScripts = ['traceability-data.js', 'development-delivery.js', 'references/source-index.js', 'criteria-panel.js', 'canvas.js'];
const scriptPositions = requiredScripts.map((script) => html.indexOf(`src="${script}"`));
for (let index = 0; index < requiredScripts.length; index += 1) {
  expect(scriptPositions[index] >= 0, `missing script ${requiredScripts[index]}`);
  if (index > 0 && scriptPositions[index] >= 0 && scriptPositions[index - 1] >= 0) {
    expect(scriptPositions[index] > scriptPositions[index - 1], `script order must load ${requiredScripts[index - 1]} before ${requiredScripts[index]}`);
  }
}
expect(/href=["']design-system\.css["']/.test(html), 'missing design-system.css link');
expect(/\bid=["']page-preview["']/.test(html), 'missing page preview panel');
expect(/\bid=["']criteria-panel["']/.test(html), 'missing criteria panel');
expect(/<details[^>]*\bid=["']phase-2-group["'][^>]*>/i.test(html), 'missing Phase 2 collapsible group');
expect(!/<details[^>]*\bid=["']phase-2-group["'][^>]*\bopen\b/i.test(html), 'Phase 2 group must be folded by default');
expect(html.includes('Future reference / 不进入 Phase 1 验收'), 'missing Phase 2 watermark');
expect(/\bid=["']integrity-warning["']/.test(html), 'missing inline integrity warning');
expect(/grid-template-rows:\s*auto\s+auto\s+auto\s+(?:minmax\(0,\s*1fr\)|1fr)/.test(html), 'canvas app must reserve rows for header, warning, toolbar, and workspace');
for (const [className, row] of [['canvas-header', 1], ['integrity-warning', 2], ['toolbar', 3], ['workspace', 4]]) {
  expect(new RegExp(`\\.${className}\\s*\\{[^}]*grid-row:\\s*${row}`, 's').test(html), `.${className} must stay in grid row ${row}`);
}
expect(/\.canvas-sidecar\s*\{[^}]*overflow-y:\s*auto/s.test(html), 'canvas sidecar must contain vertical overflow');

const inspirationPaths = [
  'references/assets/inspiration-01-doctor-card.jpg',
  'references/assets/inspiration-02-report-cards.jpg',
  'references/assets/inspiration-03-scheduling.jpg',
  'references/assets/inspiration-04-soft-medical.jpg',
];
for (const relativePath of inspirationPaths) {
  expect(html.includes(`src="${relativePath}"`), `missing relative inspiration image ${relativePath}`);
  try {
    await access(path.join(canvasDirectory, relativePath), constants.R_OK);
  } catch {
    failures.push(`inspiration image is not readable: ${relativePath}`);
  }
}

for (const relativePath of ['development-delivery.js', 'references/source-index.js', 'criteria-panel.js', 'canvas.js']) {
  try {
    await access(path.join(canvasDirectory, relativePath), constants.R_OK);
  } catch {
    failures.push(`required implementation file is not readable: ${relativePath}`);
  }
}

try {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(await readFile(path.join(canvasDirectory, 'traceability-data.js'), 'utf8'), sandbox);
  vm.runInContext(await readFile(path.join(canvasDirectory, 'references', 'source-index.js'), 'utf8'), sandbox);
  const sourcePaths = sandbox.window.AMPLIFON_SOURCE_PATHS;
  expect(sourcePaths && typeof sourcePaths === 'object', 'source index must assign window.AMPLIFON_SOURCE_PATHS');
  const { sourceManifest } = await import(pathToFileURL(path.join(canvasDirectory, 'references', 'source-manifest.js')).href);
  for (const source of sourceManifest) {
    expect(sourcePaths?.[source.sourceId] === `references/${source.localPath}`, `${source.sourceId} browser path must mirror source-manifest.js localPath`);
  }
  for (const screen of sandbox.window.AMPLIFON_TRACEABILITY?.screens ?? []) {
    const sourcePath = sourcePaths?.[screen.source.sourceId];
    expect(typeof sourcePath === 'string' && sourcePath.length > 0, `${screen.source.sourceId} must resolve through the source index`);
    if (sourcePath) {
      expect(!path.isAbsolute(sourcePath), `${screen.source.sourceId} source path must be relative`);
      try {
        await access(path.join(canvasDirectory, sourcePath), constants.R_OK);
      } catch {
        failures.push(`${screen.source.sourceId} resolved source is not readable: ${sourcePath}`);
      }
    }
  }
} catch (error) {
  failures.push(`source index cannot be evaluated: ${error.message}`);
}

if (failures.length) {
  console.error(`FAIL canvas validation (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS 7 lanes; PASS filters; PASS Phase 2 folded; PASS inspiration gallery');
}
