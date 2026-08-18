import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const validators = ['validate-source-mapping.mjs','validate-contracts.mjs','validate-mobile-runtime.mjs','validate-pc-runtime.mjs','validate-delivery-package.mjs','validate-phase1-corrected-scope.mjs','validate-referral-simulation.mjs','validate-it-checklist.mjs','validate-mobile-prototype-v2.mjs'];
const failures = [];
for (const validator of validators) {
  const result = spawnSync(process.execPath, [path.join(directory, validator)], { encoding:'utf8' });
  const output = [result.stdout, result.stderr].filter(Boolean).join('').trim();
  console.log(`${result.status === 0 ? 'PASS' : 'FAIL'} ${validator}`);
  if (output) console.log(output.split('\n').map((line) => `  ${line}`).join('\n'));
  if (result.status !== 0) failures.push(validator);
}
if (failures.length) {
  console.error(`FAIL Phase 1 delivery suite: ${failures.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`PASS Phase 1 delivery suite (${validators.length}/${validators.length} validators)`);
}
