import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contractDir = path.join(root, 'contracts');
const expectedOperations = [
  'getMemberProfile', 'getServiceSummary', 'getBenefits', 'getMemberCode', 'refreshMemberCode',
  'getReferralRules', 'createInvitation', 'checkReferralEligibility', 'bindReferral', 'getReferralProgress',
  'getPointsAccounts', 'getOrganizationContext', 'getDashboardMetrics', 'getExceptions',
  'submitBindingReview', 'actOnException', 'generateMonthlyReport', 'exportMonthlyReport',
  'getProducts', 'getStores', 'getMallCatalog', 'getAnalyticsSummary', 'ingestBusinessEvent',
  'getProductDetail', 'getStoreDetail', 'getMallProduct', 'getAddresses', 'upsertAddress', 'createRedemption',
  'getMembers', 'getAmbassadorMigration', 'getRewardReconciliation', 'getReports', 'getRuleVersions',
];
const requiredScreens = [
  'MP-HOME-01', 'MP-SERVICE-01', 'MP-BENEFITS-01', 'MP-MEMBER-CODE-01', 'MP-REFERRAL-01',
  'MP-REFERRAL-02', 'MP-REFERRAL-03', 'MP-REFERRAL-04', 'MP-POINTS-01', 'MP-MY-01',
  'PC-DASHBOARD-01', 'PC-STORE-01', 'PC-EXCEPTION-01',
  'MP-PRODUCTS-01', 'MP-STORES-01', 'MP-MALL-01', 'MP-MALL-PRODUCT-01', 'PC-ANALYTICS-01',
  'MP-PRODUCT-DETAIL-01', 'MP-STORE-DETAIL-01', 'MP-MALL-ADDRESS-01', 'MP-MALL-CONFIRM-01',
  'PC-REWARDS-01', 'PC-MEMBERS-01', 'PC-AMBASSADORS-01', 'PC-REPORTS-01', 'PC-RULES-01',
];
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };

async function readJson(relativePath) {
  try {
    return JSON.parse(await readFile(path.join(root, relativePath), 'utf8'));
  } catch (error) {
    failures.push(`${relativePath} must be readable JSON: ${error.message}`);
    return {};
  }
}

const openapi = await readJson('contracts/openapi.json');
const dataContracts = await readJson('contracts/data-contracts.json');
const events = await readJson('contracts/event-catalog.json');
const permissions = await readJson('contracts/permissions.json');
const fixtures = await readJson('contracts/fixtures/success.json');

expect(openapi.openapi === '3.1.0', 'OpenAPI version must be 3.1.0');
const operations = [];
for (const [route, methods] of Object.entries(openapi.paths ?? {})) {
  expect(route.startsWith('/v1/'), `OpenAPI route must use /v1: ${route}`);
  for (const operation of Object.values(methods)) if (operation?.operationId) operations.push(operation.operationId);
}
expect(new Set(operations).size === operations.length, 'OpenAPI operationId values must be unique');
for (const operationId of expectedOperations) {
  expect(operations.includes(operationId), `OpenAPI missing operationId ${operationId}`);
  const fixture = fixtures[operationId];
  expect(Boolean(fixture), `success fixture missing ${operationId}`);
  if (!fixture) continue;
  expect(typeof fixture.requestId === 'string' && fixture.requestId.length > 0, `${operationId} fixture needs requestId`);
  expect(Object.hasOwn(fixture, 'data'), `${operationId} fixture needs data`);
  expect(fixture.asOf === 'illustrative', `${operationId} fixture asOf must be illustrative`);
  expect(fixture.source === '待确认', `${operationId} fixture source must be 待确认`);
  expect(fixture.status === 'mock', `${operationId} fixture status must be mock`);
  expect(Array.isArray(fixture.errors), `${operationId} fixture errors must be an array`);
}

expect(JSON.stringify(permissions.hierarchyLevels) === JSON.stringify(['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE']), 'permissions hierarchy must be GLOBAL → REGION → AREA → CITY → STORE');
expect(JSON.stringify(permissions.viewScopes) === JSON.stringify(['HQ', 'STORE']), 'permissions view scopes must be HQ and STORE');
expect(Array.isArray(permissions.roles) && permissions.roles.length >= 5, 'permissions must define at least five roles');

expect(Array.isArray(dataContracts.entities) && dataContracts.entities.length >= 12, 'data contracts must define at least twelve entities');
for (const entity of dataContracts.entities ?? []) {
  expect(typeof entity.entityId === 'string' && entity.entityId, 'each data entity needs entityId');
  expect(typeof entity.owner === 'string' && entity.owner, `${entity.entityId} needs owner or 待确认`);
  expect(typeof entity.sot === 'string' && entity.sot, `${entity.entityId} needs SoT or 待确认`);
  expect(Array.isArray(entity.fields) && entity.fields.length > 0, `${entity.entityId} needs fields`);
}

expect(Array.isArray(events.events) && events.events.length >= expectedOperations.length, 'event catalog must cover every operation');
for (const operationId of expectedOperations) {
  const relatedEvents = (events.events ?? []).filter((event) => event.operationId === operationId);
  expect(relatedEvents.length >= 1, `${operationId} needs at least one event`);
  expect(relatedEvents.some((event) => Array.isArray(event.screenIds) && event.screenIds.length > 0), `${operationId} event needs screenIds`);
}
const coveredScreens = new Set((events.events ?? []).flatMap((event) => event.screenIds ?? []));
for (const screenId of requiredScreens) expect(coveredScreens.has(screenId), `${screenId} must be covered by the event catalog`);

let contractsSource = '';
let mockSource = '';
try {
  await access(path.join(root, 'app/shared/contracts.js'), constants.R_OK);
  await access(path.join(root, 'app/shared/mock-api.js'), constants.R_OK);
  contractsSource = await readFile(path.join(root, 'app/shared/contracts.js'), 'utf8');
  mockSource = await readFile(path.join(root, 'app/shared/mock-api.js'), 'utf8');
} catch (error) {
  failures.push(`shared contract runtime must be readable: ${error.message}`);
}

if (contractsSource && mockSource) {
  const sandbox = { window: {}, URLSearchParams, setTimeout, clearTimeout, structuredClone };
  vm.createContext(sandbox);
  vm.runInContext(contractsSource, sandbox, { filename: 'contracts.js' });
  vm.runInContext(mockSource, sandbox, { filename: 'mock-api.js' });
  expect(Boolean(sandbox.window.AmplifonContracts), 'contracts.js must expose AmplifonContracts');
  expect(typeof sandbox.window.AmplifonMockApi?.request === 'function', 'mock-api.js must expose request(operationId, input, options)');
  for (const operationId of expectedOperations) expect(Boolean(sandbox.window.AmplifonContracts?.operations?.[operationId]), `runtime contracts missing ${operationId}`);
  const response = await sandbox.window.AmplifonMockApi?.request('getMemberProfile', {}, { outcome: 'success', delay: 0 });
  expect(response?.status === 'mock' && response?.asOf === 'illustrative', 'mock adapter success must return the canonical mock envelope');
  const errorResponse = await sandbox.window.AmplifonMockApi?.request('getMemberProfile', {}, { outcome: 'error', delay: 0 });
  expect(errorResponse?.status === 'error' && errorResponse?.errors?.[0]?.code === 'MOCK_ERROR', 'mock adapter error must be deterministic');
}

if (failures.length) {
  console.error(`FAIL contracts (${failures.length} issues)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`PASS ${expectedOperations.length} operations; PASS fixtures/envelopes; PASS hierarchy/permissions; PASS data/events/mock adapter`);
}
