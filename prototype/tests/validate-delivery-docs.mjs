import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
const files = [
  'brd-phase1.md',
  'frontend-backend-contract.md',
  'field-mapping.md',
  'test-cases.md',
  'figma-traceability.md',
];

for (const file of files) {
  assert.ok(existsSync(path.join(docs, file)), `${file} exists`);
}

const content = Object.fromEntries(files.map((file) => [file, readFileSync(path.join(docs, file), 'utf8')]));
const allDocs = Object.values(content).join('\n');
const fieldMap = content['field-mapping.md'];
const contract = content['frontend-backend-contract.md'];
const testCases = content['test-cases.md'];
const brd = content['brd-phase1.md'];
const traceability = content['figma-traceability.md'];

for (const field of ['wechat_nickname', 'crm_customer_name', 'display_salutation', 'binding_status', 'referral_inviter_id']) {
  assert.match(fieldMap, new RegExp('\\\\| `'+ field +'` \\|'), `field mapping retains ${field}`);
}
for (const column of ['Screen / use case', 'API direction', 'Availability', 'Current field', 'New field', 'PII / masking', 'Validation', 'Failure / fallback']) {
  assert.ok(fieldMap.includes(column), `field mapping has ${column} column`);
}
for (const marker of ['群脉客户直签', '预约不在本期', '不可同步', '家庭协同', '定期推送']) {
  assert.ok(brd.includes(marker), `BRD carries Phase 1 boundary: ${marker}`);
}
for (const marker of ['GET / POST', 'PENDING_INTEGRATION', 'Idempotency-Key', 'GLOBAL → REGION → AREA → CITY → STORE', 'IT 确认 Owner']) {
  assert.ok(contract.includes(marker), `contract retains ${marker}`);
}
assert.match(testCases, /LOCAL PASS/);
assert.match(testCases, /INTEGRATION REQUIRED/);
assert.match(testCases, /OUT OF SCOPE/);
assert.match(testCases, /接口联调后验收/);
assert.match(testCases, /Gate/);
assert.match(traceability, /MP-REFERRAL-01/);
assert.match(traceability, /PC-DASHBOARD-HQ/);
assert.match(traceability, /data-action="share"/);
assert.match(traceability, /AmplifonDemoStore/);
for (const marker of ['TO' + 'DO', 'TB' + 'D', 'PLACE' + 'HOLDER']) {
  assert.ok(!allDocs.includes(marker), `undefined marker ${marker}`);
}

console.log(`PASS ${files.length} Phase 1 handoff documents; PASS field/API/test/traceability gates`);
