import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'source-manifest.json');
const expected = new Map([
  ['MP-HOME-01', 'app/pages/home.html'],
  ['MP-SERVICE-01', 'app/pages/service.html'],
  ['MP-HEARING-TEST-01', 'app/pages/hearing-test.html'],
  ['MP-BENEFITS-01', 'app/pages/benefits.html'],
  ['MP-MEMBER-CODE-01', 'app/pages/code.html'],
  ['MP-REFERRAL-01', 'app/pages/r1.html'],
  ['MP-REFERRAL-02', 'app/pages/r2.html'],
  ['MP-REFERRAL-03', 'app/pages/r3.html'],
  ['MP-REFERRAL-04', 'app/pages/r4.html'],
  ['MP-POINTS-01', 'app/pages/points.html'],
  ['MP-MY-01', 'app/pages/me.html'],
  ['PC-DASHBOARD-HQ', 'app/pages/dashboard.html'],
  ['PC-DASHBOARD-STORE', 'app/pages/dashboard_store.html'],
  ['PC-STORE-01', 'app/pages/store-workbench.html'],
  ['PC-EXCEPTION-01', 'app/pages/exceptions.html'],
  ['MP-PRODUCTS-01', 'app/pages/products.html'],
  ['MP-PRODUCT-DETAIL-01', 'app/pages/product-detail.html'],
  ['MP-STORES-01', 'app/pages/stores.html'],
  ['MP-STORE-DETAIL-01', 'app/pages/store-detail.html'],
  ['MP-MALL-01', 'app/pages/mall.html'],
  ['MP-MALL-PRODUCT-01', 'app/pages/mall-product.html'],
  ['MP-MALL-ADDRESS-01', 'app/pages/mall-address.html'],
  ['MP-MALL-CONFIRM-01', 'app/pages/mall-confirm.html'],
  ['PC-ANALYTICS-01', 'app/pages/analytics.html'],
  ['PC-REWARDS-01', 'app/pages/rewards.html'],
  ['PC-MEMBERS-01', 'app/pages/members.html'],
  ['PC-AMBASSADORS-01', 'app/pages/ambassadors.html'],
  ['PC-REPORTS-01', 'app/pages/reports.html'],
  ['PC-RULES-01', 'app/pages/rules.html'],
]);
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };

let manifest = [];
try {
  manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch (error) {
  failures.push(`source-manifest.json must be readable JSON: ${error.message}`);
}

expect(Array.isArray(manifest), 'source manifest must be an array');
expect(manifest.length === expected.size, `source manifest must have ${expected.size} records; found ${manifest.length}`);

for (const [screenId, expectedPath] of expected) {
  const records = manifest.filter((record) => record.screenId === screenId);
  expect(records.length === 1, `${screenId} must occur exactly once`);
  const record = records[0];
  if (!record) continue;
  expect(record.targetPage === expectedPath, `${screenId} targetPage must be ${expectedPath}`);
  expect(['Phase 1', 'Conditional'].includes(record.phase), `${screenId} must be Phase 1 or Conditional`);
  expect(['Adopt', 'Adapt', 'Create'].includes(record.treatment), `${screenId} must declare Adopt/Adapt/Create`);
  expect(['390x844', '1440x900'].includes(record.viewport), `${screenId} must declare the approved viewport`);
  const absolute = path.join(root, record.targetPage);
  try {
    await access(absolute, constants.R_OK);
    const html = await readFile(absolute, 'utf8');
    expect(/<!doctype html>/i.test(html), `${screenId} must be a standalone HTML document`);
    expect(new RegExp(`data-screen-id=["']${screenId}["']`).test(html), `${screenId} must expose one canonical data-screen-id root`);
    expect((html.match(new RegExp(`data-screen-id=["']${screenId}["']`, 'g')) ?? []).length === 1, `${screenId} canonical root must be unique`);
    expect(!/(?:src|href)=["']https?:\/\//i.test(html), `${screenId} must not use remote assets`);
  } catch (error) {
    failures.push(`${screenId} target is unreadable: ${error.message}`);
  }
}

if (failures.length) {
  console.error(`FAIL source mapping (${failures.length} issues)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`PASS ${expected.size} source/canonical mappings; PASS local assets`);
}
