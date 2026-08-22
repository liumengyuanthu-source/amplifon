import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MOBILE_390, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function createContext() {
  const storage = new Map();
  const listeners = new Map();
  const body = { dataset: { screenId: 'MP-HOME-01' } };
  const document = {
    body,
    readyState: 'complete',
    querySelectorAll: () => [],
    addEventListener: () => {},
  };
  const context = {
    console,
    document,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
    },
    CustomEvent: function CustomEvent(type, options) { this.type = type; this.detail = options?.detail; },
    addEventListener: (type, handler) => listeners.set(type, handler),
    dispatchEvent: (event) => listeners.get(event.type)?.(event),
    setTimeout,
    clearTimeout,
  };
  context.window = context;
  context.globalThis = context;
  return { context: vm.createContext(context), storage };
}

function load(context, relativePath) {
  vm.runInContext(readFileSync(path.join(root, relativePath), 'utf8'), context, { filename: relativePath });
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

const migrationHarness = createContext();
migrationHarness.storage.set('amplifon-demo-state-v1', JSON.stringify({
  points: { availableBalance: 60, transactions: [{ type: 'redeem', points: -1200 }] },
  mall: { orders: [{ orderId: 'DEMO-LEGACY-01' }] },
  referral: { stages: [{ stage: 'TESTED' }] },
  shareEvents: [{ channel: 'WECHAT_FRIEND', at: '2026-08-01' }]
}));
load(migrationHarness.context, 'shared/demo-store.js');
const migrated = migrationHarness.context.AmplifonDemoStore.getState();
assert.ok(migrationHarness.storage.has('amplifon-demo-state-v2'), 'v1 migration persists the v2 state immediately');
assert.equal(migrated.points.availableBalance, 2680, 'v1 migration adopts the approved Section 1 demo balance');
assert.deepEqual(plain(migrated.points.transactions), [{ type: 'redeem', points: -1200 }]);
assert.deepEqual(plain(migrated.mall.orders), [{ orderId: 'DEMO-LEGACY-01' }]);
assert.deepEqual(plain(migrated.referral.stages), [{ stage: 'TESTED' }]);
assert.deepEqual(plain(migrated.shareEvents), [], 'v1 migration excludes legacy display-only share events');

const storeIdMigrationHarness = createContext();
storeIdMigrationHarness.storage.set('amplifon-demo-state-v2', JSON.stringify({
  schemaVersion: 2,
  member: { homeStoreId: 'STORE-XH-001' },
  store: { selectedStoreId: 'STORE-XH-001' },
  referral: { storeId: 'STORE-XH-001', orgScope: 'STORE-XH-001', stages: [] },
  points: { transactions: [{ type: 'earn', points: 20, storeId: 'STORE-XH-001', orgScope: 'STORE-XH-001' }] },
  analytics: { events: [{ eventName: 'legacy_store', storeId: 'STORE-XH-001', orgScope: 'STORE-XH-001' }] },
  shareEvents: [{ channel: 'WECHAT_FRIEND', storeId: 'STORE-XH-001', orgScope: 'STORE-XH-001' }]
}));
load(storeIdMigrationHarness.context, 'shared/demo-store.js');
const storeIdMigrated = plain(storeIdMigrationHarness.context.AmplifonDemoStore.getState());
assert.equal(storeIdMigrated.store.selectedStoreId, 'STORE-XUHUI-001');
assert.equal(storeIdMigrated.member.homeStoreId, 'STORE-XUHUI-001');
assert.equal(storeIdMigrated.referral.storeId, 'STORE-XUHUI-001');
assert.equal(storeIdMigrated.referral.orgScope, 'STORE-XUHUI-001');
assert.equal(storeIdMigrated.points.transactions[0].storeId, 'STORE-XUHUI-001');
assert.equal(storeIdMigrated.analytics.events[0].orgScope, 'STORE-XUHUI-001');
assert.equal(storeIdMigrated.shareEvents[0].storeId, 'STORE-XUHUI-001');
const persistedStoreIdMigration = JSON.parse(storeIdMigrationHarness.storage.get('amplifon-demo-state-v2'));
assert.equal(persistedStoreIdMigration.store.selectedStoreId, 'STORE-XUHUI-001', 'legacy store-ID crosswalk persists immediately');

const { context, storage } = createContext();
load(context, 'shared/contracts.js');
load(context, 'shared/demo-store.js');
for (const source of ['shared/figma-state.js', 'shared/analytics-demo.js']) {
  if (existsSync(path.join(root, source))) load(context, source);
}
load(context, 'shared/mock-api.js');

const contracts = context.AmplifonContracts;
const store = context.AmplifonDemoStore;
const guest = store.getState();

assert.deepEqual(Array.from(contracts.identityModes || []), ['GUEST', 'MEMBER', 'INVITEE']);
assert.deepEqual(Array.from(contracts.bindingStatuses || []), ['UNBOUND', 'PENDING_VERIFICATION', 'BOUND']);
assert.deepEqual(Array.from(contracts.referralStages || []), ['CREATED', 'SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND', 'ARRIVED', 'TESTED', 'PURCHASED']);
assert.equal(guest.schemaVersion, 2);
assert.equal(guest.identity.wechatNickname, '上善若水');
assert.equal(guest.identity.crmCustomerName, null);
assert.equal(guest.identity.displaySalutation, '上善若水');
assert.equal(guest.identity.bindingStatus, 'UNBOUND');
assert.equal(guest.identity.referralInviterId, null);
assert.equal(guest.member.memberId, null);
assert.equal(guest.mall.selectedSku, 'SKU-DRYBOX-001');
assert.equal(guest.mall.addressId, 'ADDR-DEMO-01');
assert.equal(guest.referral.referralId, 'REF-DEMO-001');

const member = store.setIdentity('MEMBER');
assert.equal(member.identity.mode, 'MEMBER');
assert.equal(member.identity.crmCustomerName, '王秀兰');
assert.equal(member.identity.displaySalutation, '王阿姨');
assert.equal(member.identity.bindingStatus, 'BOUND');
assert.deepEqual(JSON.parse(JSON.stringify(store.getDisplayIdentity())), {
  mode: 'MEMBER',
  wechatNickname: '爱听戏的王阿姨',
  crmCustomerName: '王秀兰',
  displaySalutation: '王阿姨',
  bindingStatus: 'BOUND',
  referralInviterId: null,
  tierLabel: '金卡会员',
});

store.setIdentity('INVITEE');
const verified = store.verifyMember();
assert.equal(verified.identity.mode, 'MEMBER');
assert.equal(verified.identity.referralInviterId, 'MEM-WANG-001');
assert.equal(verified.member.memberId, 'MEM-WANG-001');

let networkCalls = 0;
context.fetch = () => { networkCalls += 1; throw new Error('network not allowed'); };
context.XMLHttpRequest = function XMLHttpRequest() { networkCalls += 1; };
context.navigator = { sendBeacon: () => { networkCalls += 1; return true; } };
context.WebSocket = function WebSocket() { networkCalls += 1; };
const event = context.AmplifonAnalytics.track('home_view', { entry: 'fixture' });
assert.equal(event.eventName, 'home_view');
assert.equal(event.screenId, 'MP-HOME-01');
assert.equal(event.memberId, 'MEM-WANG-001');
assert.equal(event.referralId, 'REF-DEMO-001');
assert.equal(event.entry, 'fixture');
assert.equal(context.AmplifonAnalytics.getEvents().length, 1);
assert.equal(networkCalls, 0, 'analytics must remain local-only');

assert.deepEqual(plain(await context.AmplifonMockApi.request('identity.verify', { phoneLast4: '8826' }, { delay: 0 })), {
  ok: true,
  memberId: 'MEM-WANG-001',
});
assert.deepEqual(plain(await context.AmplifonMockApi.request('identity.verify', { phoneLast4: '0000' }, { delay: 0 })), {
  ok: false,
  error: { code: 'MEMBER_NOT_FOUND', message: '未找到会员，请联系门店' },
});
assert.deepEqual(plain(await context.AmplifonMockApi.request('store.intent', { storeId: 'STORE-XUHUI-001' }, { delay: 0 })), {
  ok: true,
  intentId: 'INTENT-DEMO-001',
  storeId: 'STORE-XUHUI-001',
});
assert.deepEqual(plain(await context.AmplifonMockApi.request('referral.bind', {}, { delay: 0 })), {
  ok: true,
  referralId: 'REF-DEMO-001',
  leadId: 'LEAD-DEMO-001',
});
assert.deepEqual(plain(await context.AmplifonMockApi.request('missing.route', {}, { delay: 0 })), {
  ok: false,
  error: { code: 'MOCK_ROUTE_NOT_FOUND' },
});

assert.ok(storage.has('amplifon-demo-state-v2'), 'v2 state should be persisted locally');
store.reset();
assert.equal(store.getState().points.availableBalance, 2680, 'reset restores the published demo balance');

function pageUrl(file, identity) {
  const url = new URL(pathToFileURL(path.join(root, 'screens', file)).href);
  if (identity) url.searchParams.set('identity', identity);
  return url.href;
}

async function bodyText(cdp) {
  return cdp.evaluate("document.body.innerText.replace(/\\s+/g, ' ').trim()");
}

async function visible(cdp, selector) {
  return cdp.evaluate(`(() => {
    const node = document.querySelector(${JSON.stringify(selector)});
    if (!node) return false;
    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  })()`);
}

async function visibleMatches(cdp, selector) {
  return cdp.evaluate(`(() => Array.from(document.querySelectorAll(${JSON.stringify(selector)}))
    .filter((node) => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    })
    .map((node) => ({
      tag: node.tagName.toLowerCase(),
      private: node.getAttribute('data-member-private'),
      module: node.getAttribute('data-personal-module'),
      href: node.getAttribute('href'),
    })))()`);
}

async function navigateIdentity(cdp, identity, file = 'home.html') {
  await cdp.send('Page.navigate', { url: pageUrl(file, identity) });
  await cdp.waitFor(
    `location.search === ${JSON.stringify(`?identity=${identity}`)} && document.body?.dataset.identityMode === ${JSON.stringify(identity)}`,
    `${file} ${identity} fixture`,
  );
}

const browserFailures = [];
const cdp = await launchBrowser(root);
try {
  await cdp.navigate('home.html', MOBILE_390);

  await navigateIdentity(cdp, 'guest');
  const guestText = await bodyText(cdp);
  if (!guestText.includes('上善若水')) browserFailures.push('guest nickname');
  if (guestText.includes('金卡会员')) browserFailures.push('guest private tier hidden');
  const guestHomePrivateNodes = await visibleMatches(cdp, '[data-member-private]');
  if (guestHomePrivateNodes.length) browserFailures.push(`guest member-private content hidden (visible ${JSON.stringify(guestHomePrivateNodes)})`);
  if (/下一次预约|下一次服务|预约提醒|预约时间/.test(guestText)) browserFailures.push('appointment copy absent');

  await navigateIdentity(cdp, 'member');
  const memberText = await bodyText(cdp);
  if (!memberText.includes('王阿姨')) browserFailures.push('member salutation');
  if (!(await visible(cdp, '[data-member-private="points"]'))) browserFailures.push('member points visible');

  await navigateIdentity(cdp, 'invitee');
  const inviteeText = await bodyText(cdp);
  if (!inviteeText.includes('王阿姨邀请')) browserFailures.push('inviter context');
  if (!(await visible(cdp, '[data-verify-member]'))) browserFailures.push('invitee verification');
  const inviteeHomePrivateNodes = await visibleMatches(cdp, '[data-member-private]');
  if (inviteeHomePrivateNodes.length) browserFailures.push(`invitee member-private content hidden (visible ${JSON.stringify(inviteeHomePrivateNodes)})`);

  for (const identity of ['guest', 'invitee']) {
    await navigateIdentity(cdp, identity, 'me.html');
    const exposedPrivateNodes = await visibleMatches(cdp, '[data-member-private]');
    if (exposedPrivateNodes.length) {
      browserFailures.push(`${identity} me hides every member-private node (visible ${JSON.stringify(exposedPrivateNodes)})`);
    }

    const exposedPrivateDestinations = await visibleMatches(
      cdp,
      'a[href="products.html"],a[href="benefits.html"],a[href="mall.html"],a[href="points.html"]',
    );
    if (exposedPrivateDestinations.length) {
      browserFailures.push(`${identity} me cannot reach private destinations before verification (visible ${JSON.stringify(exposedPrivateDestinations)})`);
    }

    if (!(await visible(cdp, '[data-store-entry]')) || !(await visible(cdp, '[data-hearing-entry]'))) {
      browserFailures.push(`${identity} me keeps public store and hearing-test services visible`);
    }
  }

  const storedIdentity = await cdp.evaluate(`JSON.parse(localStorage.getItem('amplifon-demo-state-v2')).identity`);
  if (storedIdentity.mode !== 'INVITEE' || storedIdentity.crmCustomerName !== null
      || storedIdentity.wechatNickname !== '上善若水' || storedIdentity.displaySalutation !== '李伯伯'
      || storedIdentity.referralInviterId !== 'MEM-WANG-001') {
    browserFailures.push(`query fixture writes separated invitee fields through the demo store (got ${JSON.stringify(storedIdentity)})`);
  }

  await cdp.send('Page.navigate', { url: pageUrl('home.html') });
  await cdp.waitFor(
    "location.search === '' && document.body?.dataset.identityMode === 'invitee'",
    'normal navigation preserves the stored identity',
  );
} catch (error) {
  browserFailures.push(`browser identity runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(browserFailures.length, 0, `Home identity violations (${browserFailures.length}):\n${browserFailures.map((item) => `- ${item}`).join('\n')}`);

console.log('PASS unified identity state, local analytics, and deterministic mock routes');
console.log('PASS home renders guest, member, and invitee privacy states');
console.log('PASS guest and invitee me pages hide every member-private node and route while retaining public services');
console.log('PASS prototype identity query writes through the demo store without resetting normal navigation');
