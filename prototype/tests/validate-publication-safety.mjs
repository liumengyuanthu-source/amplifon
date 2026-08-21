import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testsDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testsDirectory, '..');
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

function textFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return textFiles(target);
    if (!entry.isFile() || entry.name.endsWith('.png')) return [];
    return [target];
  });
}

const forbiddenFragments = [
  ['/', 'Users', '/'].join(''),
  ['.', 'worktrees'].join(''),
  ['/', 'Applications'].join(''),
  ['/', 'usr', 'bin'].join('/'),
  ['outputs', 'amplifon-phase1-integrated-0820'].join('/'),
];

for (const file of textFiles(root)) {
  const source = readFileSync(file, 'utf8');
  for (const fragment of forbiddenFragments) {
    check(!source.includes(fragment), `${path.relative(root, file)} contains forbidden public path fragment ${fragment}`);
  }
}

const runAll = readFileSync(path.join(testsDirectory, 'run-all.mjs'), 'utf8');
check(runAll.includes("'validate-publication-safety.mjs'"), 'run-all must execute the publication-safety validator');
check(runAll.includes("await writeFile(outputFile, '');"), 'run-all must clear a stale transcript before running publication safety');
check(!runAll.includes('process.execPath'), 'run-all must invoke validators through the stable node command');
check(!runAll.includes('path.join(testsDirectory, validator)'), 'run-all must not invoke validators with an absolute tests directory');
check(!/const header[^\n]*process\.execPath/.test(runAll), 'run-all transcript command must not include process.execPath');
check(!/const header[^\n]*testsDirectory/.test(runAll), 'run-all transcript command must not include the absolute tests directory');
check(runAll.includes('node prototype/tests/'), 'run-all must emit stable prototype/tests command labels');
check(runAll.includes('prototype/artifacts/validation-output.txt'), 'run-all must emit a stable relative artifact label');

for (const logger of ['validate-shell-runtime.mjs', 'validate-responsive.mjs', 'validate-business-runtime.mjs']) {
  const source = readFileSync(path.join(testsDirectory, logger), 'utf8');
  check(!source.includes('${cdp.chromeBinary}'), `${logger} must not print the discovered browser absolute path`);
  check(source.includes('system Chrome'), `${logger} must use the stable public browser label`);
}
const responsive = readFileSync(path.join(testsDirectory, 'validate-responsive.mjs'), 'utf8');
check(!responsive.includes('${screenshots}'), 'validate-responsive.mjs must not print the absolute screenshot directory');

for (const validator of [
  'validate-inventory.mjs',
  'validate-mobile-contract.mjs',
  'validate-me-experience.mjs',
  'validate-click-chains.mjs',
]) {
  const source = readFileSync(path.join(testsDirectory, validator), 'utf8');
  check(source.includes('fileURLToPath(import.meta.url)'), `${validator} must resolve the publication root from its script location`);
  check(!source.includes('AMPLIFON_INVENTORY_ROOT'), `${validator} must not depend on an environment-selected root`);
  check(!source.includes('process.cwd()'), `${validator} must not default from the caller working directory`);
}

const report = readFileSync(path.join(root, 'artifacts', 'verification-report.md'), 'utf8');
const readme = readFileSync(path.join(root, 'README.md'), 'utf8');
check(report.includes('node prototype/tests/run-all.mjs'), 'verification report must name the publication run-all command');
check(readme.includes('Figma Section 1'), 'README must identify the Figma Section 1 delivery version');
check(readme.includes('上善若水'), 'README must document the deterministic guest fixture');
check(readme.includes('首页不展示预约信息'), 'README must state the no-appointment home boundary');
check(report.includes('Gate G'), 'verification report must include the Gate G publication/device status');
check(report.includes('接口联调后验收'), 'verification report must distinguish integration-required acceptance');

assert.equal(failures.length, 0, `Publication safety violations (${failures.length}):\n${failures.map((failure) => `- ${failure}`).join('\n')}`);
console.log('PASS publication paths, commands, and browser discovery contain no local absolute literals');
