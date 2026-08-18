import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const required = ['BRD_Phase1.md','Frontend_Backend_Integration.md','Test_Cases.md','Verification_Report.md','design-qa.md','app/index.html','contracts/openapi.json','contracts/data-contracts.json','contracts/event-catalog.json','contracts/permissions.json'];
for (const file of required) await access(path.join(root, file)).catch(() => failures.push(`missing delivery artifact ${file}`));

const index = await readFile(path.join(root, 'app/index.html'), 'utf8');
const screenIds = ['MP-HOME-01','MP-SERVICE-01','MP-HEARING-TEST-01','MP-BENEFITS-01','MP-MEMBER-CODE-01','MP-REFERRAL-01','MP-REFERRAL-02','MP-REFERRAL-03','MP-REFERRAL-04','MP-POINTS-01','MP-MY-01','MP-PRODUCTS-01','MP-PRODUCT-DETAIL-01','MP-STORES-01','MP-STORE-DETAIL-01','MP-MALL-01','MP-MALL-PRODUCT-01','MP-MALL-ADDRESS-01','MP-MALL-CONFIRM-01','PC-DASHBOARD-HQ','PC-DASHBOARD-STORE','PC-STORE-01','PC-EXCEPTION-01','PC-ANALYTICS-01','PC-REWARDS-01','PC-MEMBERS-01','PC-AMBASSADORS-01','PC-REPORTS-01','PC-RULES-01'];
for (const screenId of screenIds) expect(index.includes(screenId), `delivery hub missing ${screenId}`);
expect(!/pages\/(?:b[1-4]|f[1-3])\.html/.test(index), 'Phase 2 source pages must not be in the Phase 1 delivery hub');
expect(!/https?:\/\//.test(index), 'delivery hub must not require external URLs');

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes:true });
  const nested = await Promise.all(entries.map(async (entry) => entry.isDirectory() ? htmlFiles(path.join(directory, entry.name)) : entry.name.endsWith('.html') ? [path.join(directory, entry.name)] : []));
  return nested.flat();
}
for (const file of await htmlFiles(path.join(root, 'app'))) {
  const html = await readFile(file, 'utf8');
  for (const match of html.matchAll(/\b(?:href|src)=(['"])(.*?)\1/gi)) {
    const target = match[2];
    if (!target || target.startsWith('#') || /^(?:data:|mailto:|tel:|javascript:)/.test(target)) continue;
    if (/^https?:/.test(target)) { failures.push(`${path.relative(root,file)} has external dependency ${target}`); continue; }
    const local = target.split(/[?#]/)[0];
    await access(path.resolve(path.dirname(file), local)).catch(() => failures.push(`${path.relative(root,file)} broken local link ${target}`));
  }
}

const brd = await readFile(path.join(root, 'BRD_Phase1.md'), 'utf8');
for (const marker of ['CHAIN-A','CHAIN-B','CHAIN-C','CHAIN-D','GLOBAL→REGION→AREA→CITY→STORE']) expect(brd.includes(marker), `BRD missing ${marker}`);
expect(brd.includes('34 个 operation、22 个实体'), 'BRD G2 contract count must stay aligned to 34 operations / 22 entities');
expect(/定期[、/]订阅[或/]自动报告推送/.test(brd), 'BRD must explicitly exclude recurring/subscription/automatic report push');
const integration = await readFile(path.join(root, 'Frontend_Backend_Integration.md'), 'utf8');
expect((integration.match(/\| (?:get|refresh|create|check|bind|submit|act|generate|export|ingest|upsert)[A-Z][A-Za-z]+ \|/g) || []).length === 34, 'integration document must list 34 operations');
for (const marker of ['Idempotency-Key','PENDING_INTEGRATION','GLOBAL → REGION → AREA → CITY → STORE']) expect(integration.includes(marker), `integration document missing ${marker}`);
const tests = await readFile(path.join(root, 'Test_Cases.md'), 'utf8');
expect((tests.match(/PASS_PROTOTYPE/g) || []).length >= 30, 'test cases need at least 30 prototype passes');
expect((tests.match(/PENDING_INTEGRATION/g) || []).length >= 20, 'test cases need at least 20 integration-pending cases');
const verification = await readFile(path.join(root, 'Verification_Report.md'), 'utf8');
expect(verification.includes('PROTOTYPE_READY / INTEGRATION_PENDING'), 'verification report must keep current qualification');
const designQa = await readFile(path.join(root, 'design-qa.md'), 'utf8');
expect(designQa.trimEnd().endsWith('final result: passed'), 'design-qa.md must end with the mandatory passed result');

if (failures.length) {
  console.error(`FAIL delivery package (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`PASS ${screenIds.length}-screen delivery hub; PASS local links/Phase boundary; PASS BRD/integration/tests/verification completeness`);
}
