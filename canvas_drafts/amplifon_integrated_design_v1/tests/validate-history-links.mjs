import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const draftsRoot = path.resolve(here, '..', '..');

const historyFiles = [
  'amplifon_design_00_decision_freeze.html',
  'amplifon_design_01_persona.html',
  'amplifon_design_02_journey.html',
  'amplifon_design_03_usecases.html',
  'amplifon_design_04_prototype.html',
  'amplifon_design_04_mini_program_spec.html',
];

const failures = [];
const assert = (condition, message) => {
  if (!condition) failures.push(message);
};

const documents = new Map(
  historyFiles.map((filename) => [
    filename,
    fs.readFileSync(path.join(draftsRoot, filename), 'utf8'),
  ]),
);

for (const [filename, html] of documents) {
  assert(
    (html.match(/class="canonical-history-banner"/g) || []).length === 1,
    `${filename}: expected exactly one canonical history banner`,
  );
  assert(
    html.includes('href="amplifon_integrated_design_v1/index.html"'),
    `${filename}: missing relative link back to the integrated canvas`,
  );
  assert(
    html.includes('Canonical ID') && html.includes('历史详情板'),
    `${filename}: banner must explain Canonical ID governance and historical-detail status`,
  );

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = match[1];
    assert(!/^https?:\/\//i.test(target) && !/^\/\//.test(target), `${filename}: remote dependency is not allowed: ${target}`);
    if (/^(?:#|data:|mailto:|tel:|javascript:)/i.test(target)) continue;
    const localTarget = path.resolve(path.dirname(path.join(draftsRoot, filename)), target.split('#')[0].split('?')[0]);
    assert(fs.existsSync(localTarget), `${filename}: local target does not exist: ${target}`);
  }
}

const personaHtml = documents.get('amplifon_design_01_persona.html');
for (let index = 1; index <= 5; index += 1) {
  const canonicalId = `PER-${String(index).padStart(2, '0')}`;
  assert(personaHtml.includes(`id="persona-${canonicalId.toLowerCase()}"`), `persona board: missing stable anchor for ${canonicalId}`);
  assert(personaHtml.includes(`data-canonical-id="${canonicalId}"`), `persona board: missing canonical marker for ${canonicalId}`);
}

const journeyHtml = documents.get('amplifon_design_02_journey.html');
for (let index = 1; index <= 8; index += 1) {
  const canonicalId = `J${String(index).padStart(2, '0')}`;
  assert(journeyHtml.includes(`id="journey-${canonicalId.toLowerCase()}"`), `journey board: missing stable anchor for ${canonicalId}`);
  assert(journeyHtml.includes(`data-canonical-id="${canonicalId}"`), `journey board: missing canonical marker for ${canonicalId}`);
}
for (let index = 1; index <= 4; index += 1) {
  const canonicalId = `SCN-${String(index).padStart(2, '0')}`;
  assert(journeyHtml.includes(`id="scenario-${canonicalId.toLowerCase()}"`), `journey board: missing stable scenario anchor for ${canonicalId}`);
  assert(journeyHtml.includes(`data-canonical-id="${canonicalId}"`), `journey board: missing canonical scenario marker for ${canonicalId}`);
}

const useCaseHtml = documents.get('amplifon_design_03_usecases.html');
for (let index = 1; index <= 6; index += 1) {
  const canonicalId = `UC-${String(index).padStart(2, '0')}`;
  assert(useCaseHtml.includes(`id="usecase-${canonicalId.toLowerCase()}"`), `use-case board: missing stable anchor for ${canonicalId}`);
  assert(useCaseHtml.includes(`data-canonical-id="${canonicalId}"`), `use-case board: missing canonical marker for ${canonicalId}`);
}

const prototypeHtml = documents.get('amplifon_design_04_prototype.html');
const screenSpecHtml = documents.get('amplifon_design_04_mini_program_spec.html');
for (let index = 1; index <= 15; index += 1) {
  const alias = `P${String(index).padStart(2, '0')}`;
  const marker = `data-legacy-alias="${alias}" data-alias-status="non-primary"`;
  assert(prototypeHtml.includes(marker), `prototype board: ${alias} must be marked as a non-primary legacy alias`);
}
for (let index = 1; index <= 8; index += 1) {
  const alias = `P${String(index).padStart(2, '0')}`;
  const marker = `data-legacy-alias="${alias}" data-alias-status="non-primary"`;
  assert(screenSpecHtml.includes(marker), `screen-spec board: ${alias} must be marked as a non-primary legacy alias`);
}
assert(
  (prototypeHtml.match(/data-alias-status="non-primary"/g) || []).length === 15,
  'prototype board: expected exactly 15 non-primary legacy alias markers',
);
assert(
  (screenSpecHtml.match(/data-alias-status="non-primary"/g) || []).length === 8,
  'screen-spec board: expected exactly 8 non-primary legacy alias markers',
);

if (failures.length) {
  console.error(`FAIL ${failures.length} history-link validation issue(s)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('PASS 6 history boards linked; PASS aliases non-primary');
