import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DESKTOP_1440, MOBILE_390, launchBrowser, wait } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (relativePath) => readFileSync(path.join(root, relativePath), 'utf8');

const canonicalStoreId = 'STORE-XUHUI-001';
const legacyStoreId = 'STORE-XH-001';
const canonicalLevels = ['HQ', 'REGION_GROUP', 'REGION', 'CITY', 'STORE'];

const runAll = read('tests/run-all.mjs');
const indexHtml = read('index.html');
const readme = read('README.md');
const implementationPlan = read('docs/implementation-plan.md');
const productsHtml = read('screens/products.html');
const productDetailHtml = read('screens/product-detail.html');
const r1Html = read('screens/r1.html');
const r2Html = read('screens/r2.html');
const r4Html = read('screens/r4.html');
const meHtml = read('screens/me.html');
const storesHtml = read('screens/stores.html');
const manifest = read('shared/page-manifest.js');
const runtime = read('shared/prototype-runtime.js');
const referralRuntime = read('shared/referral-demo.js');
const docs = [
  'docs/brd-phase1.md',
  'docs/frontend-backend-contract.md',
  'docs/field-mapping.md',
  'docs/test-cases.md',
  'artifacts/verification-report.md',
].map((file) => [file, read(file)]);

check(runAll.includes("'validate-final-cross-task.mjs'"), 'run-all registers the final cross-task validator');
for (const [file, html] of [['products.html', productsHtml], ['product-detail.html', productDetailHtml]]) {
  check(html.includes('../shared/figma-state.js'), `${file} loads the unified identity runtime`);
  check(/data-member-private="products"/.test(html), `${file} declares an explicit whole-page member-private gate`);
  check(/data-product-access/.test(html) && /data-verify-member/.test(html), `${file} provides a native verification/return access state`);
}

check(/screens\/r1\.html\?identity=member/.test(indexHtml), 'public index uses an explicit member fixture for R1');
check(/screens\/r1\.html\?identity=member/.test(readme), 'README uses an explicit member fixture for R1');
check(!/data-referral-progress-entry/.test(r1Html) && /data-referral-progress-entry/.test(meHtml), 'R1 preserves the single-CTA reference while Me owns the R4 progress entry');
check(/r3\.html\?invitee=1/.test(indexHtml), 'public index R3 entry uses the invitee fixture');
check(/r3\.html\?invitee=1/.test(readme), 'README R3 entry uses the invitee fixture');
check(/data-share-channel="WECHAT_FRIEND"/.test(r2Html), 'R2 exposes the direct WeChat friend share action');
check(/R3[^\n<]*(受邀|好友打开)/.test(indexHtml) && /R4[^\n<]*邀请进度/.test(indexHtml), 'public index labels R3/R4 by their actual roles');
check(/R3[^\n]*(受邀|好友打开)/.test(readme) && /R4[^\n]*邀请进度/.test(readme), 'README labels R3/R4 by their actual roles');

for (const forbidden of ['李叔叔', '周阿姨', '陈伯伯', '+30,000', '+7,500']) {
  check(!r4Html.includes(forbidden), `R4 has no second hard-coded fact: ${forbidden}`);
}
check(!/<div class="card item">/.test(r4Html), 'R4 contains no static referral record cards beside the DemoStore renderer');
assert.doesNotMatch(r4Html + referralRuntime, /data-referral-advance|推进演示阶段|advanceProgress/);
assert.doesNotMatch(referralRuntime, /NEXT_STAGE|AmplifonReferralDemo[^\n]*advanceReferral/);

const hierarchySource = path.join(root, 'shared', 'organization-hierarchy.js');
let hierarchy;
try {
  const context = vm.createContext({ window: {} });
  vm.runInContext(readFileSync(hierarchySource, 'utf8'), context, { filename: 'organization-hierarchy.js' });
  hierarchy = JSON.parse(JSON.stringify(context.window.AmplifonOrganizationHierarchy));
} catch (error) {
  failures.push(`machine-readable hierarchy loads: ${error.message}`);
}
check(JSON.stringify(hierarchy?.levels) === JSON.stringify(canonicalLevels), `machine-readable hierarchy exposes ${canonicalLevels.join(' → ')}`);
for (const [file, source] of docs) {
  check(source.includes(canonicalLevels.join(' → ')), `${file} declares the canonical runtime hierarchy`);
  check(!/GLOBAL\s*(?:→|->)\s*REGION\s*(?:→|->)\s*AREA/.test(source), `${file} removes the obsolete GLOBAL/AREA hierarchy`);
}

const canonicalIdFiles = [
  ['screens/stores.html', storesHtml],
  ['screens/store-detail.html', read('screens/store-detail.html')],
  ['shared/prototype-runtime.js', runtime],
  ['shared/demo-store.js', read('shared/demo-store.js')],
];
for (const [file, source] of canonicalIdFiles) {
  check(source.includes(canonicalStoreId), `${file} uses the canonical Xuhui ID`);
}
check(/AmplifonOrganizationHierarchy/.test(read('shared/ops-runtime.js')), 'ops runtime consumes the machine-readable organization hierarchy');
check(!storesHtml.includes(legacyStoreId), 'mobile store HTML contains no legacy Xuhui ID');
check(!runtime.includes(legacyStoreId), 'mobile runtime contains no legacy Xuhui ID');

check(!/toggleAttribute\('aria-current'/.test(read('shared/prototype-shell.js')), 'active tabs set aria-current="page" rather than an empty attribute');
check(/\.gear\{[^}]*display:none!important/.test(meHtml), 'Section 1 me page omits the non-Figma settings control');
check(!/<div class="support">[\s\S]*?<small>/.test(meHtml), 'me support caption does not use a small element');
check(/data-distance-sort aria-pressed="false"/.test(storesHtml), 'distance sort initial ARIA state matches near-first ordering');
check(!/\/\* 4\) 测听答题 \*\/[\s\S]*?data-hearing-answer[\s\S]*?\/\* 5\)/.test(runtime), 'hearing selected-state handling is not an unreachable delegated branch');
check(/file: 'products\.html'[^\n]*title: '我的产品'/.test(manifest), 'products manifest title is 我的产品');
check(/<b>我的产品<\/b><span>products<\/span>/.test(indexHtml), 'public products label is 我的产品');
check(/<b>产品详情<\/b><span>product-detail<\/span>/.test(indexHtml), 'public product detail label is 产品详情');
check(
  /20 个移动页/.test(implementationPlan)
    && /10 个 PC 页/.test(implementationPlan)
    && /正式 Figma Section 1 截图/.test(implementationPlan)
    && /Gate G/.test(implementationPlan),
  'implementation plan states the current 20-mobile/10-PC inventory, formal screenshot evidence, and Gate G',
);

function pageUrl(relativePath) {
  return pathToFileURL(path.join(root, relativePath)).href;
}

async function visibleSummary(cdp, selector) {
  return cdp.evaluate(`(() => Array.from(document.querySelectorAll(${JSON.stringify(selector)})).filter((node) => {
    const style = getComputedStyle(node); const rect = node.getBoundingClientRect();
    return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  }).map((node) => ({ tag: node.tagName, text: node.textContent.replace(/\\s+/g, ' ').trim(), href: node.getAttribute('href'), field: node.dataset.productField || '', productId: node.dataset.productId || '' })))()`);
}

async function openFreshPublicIndex(cdp) {
  await cdp.send('Page.navigate', { url: pageUrl('index.html') });
  await cdp.waitFor(`document.querySelector('a[data-demo-route="member-referral"]')`, 'public referral index');
  await cdp.evaluate(`localStorage.clear()`);
}

const cdp = await launchBrowser(root);
try {
  for (const identity of ['guest', 'invitee', 'member']) {
    for (const page of ['products.html', 'product-detail.html']) {
      await cdp.send('Page.navigate', { url: `${pageUrl(`screens/${page}`)}?identity=${identity}` });
      await cdp.waitFor(`document.body?.dataset.identityMode === ${JSON.stringify(identity)}`, `${page} ${identity} identity`);
      const state = await cdp.evaluate(`({
        mode: window.AmplifonDemoStore?.getState().identity.mode,
        figma: Boolean(window.AmplifonFigmaState),
        privateVisible: Array.from(document.querySelectorAll('[data-member-private="products"]')).some((node) => !node.hidden && getComputedStyle(node).display !== 'none'),
        productFields: Array.from(document.querySelectorAll('[data-product-field]')).filter((node) => !node.closest('[hidden]') && getComputedStyle(node).display !== 'none').length,
        productIds: Array.from(document.querySelectorAll('[data-product-id]')).filter((node) => !node.closest('[hidden]') && getComputedStyle(node).display !== 'none').length,
        accessVisible: Array.from(document.querySelectorAll('[data-product-access]')).some((node) => !node.hidden && getComputedStyle(node).display !== 'none'),
        verify: Boolean(document.querySelector('[data-product-access] [data-verify-member]')),
        returnHref: document.querySelector('[data-product-access] a[href]')?.getAttribute('href') || '',
      })`);
      check(state.mode === identity.toUpperCase() && state.figma, `${page} ${identity} uses the shared identity runtime`);
      if (identity === 'member') {
        check(state.privateVisible && state.productFields > 0 && state.productIds > 0 && !state.accessVisible, `${page} member renders the normal private product page`);
      } else {
        check(!state.privateVisible && state.productFields === 0 && state.productIds === 0, `${page} ${identity} exposes zero visible product/private fields`);
        check(state.accessVisible && state.verify && /\.html$/.test(state.returnHref), `${page} ${identity} provides native deterministic verify and return controls`);
      }
    }
  }

  // A. Inviter-owned public path: every public inviter entry is deterministic MEMBER / 王阿姨.
  await openFreshPublicIndex(cdp);
  const publicReferralHrefs = await cdp.evaluate(`(() => ({
    r1: document.querySelector('a.card[href*="screens/r1.html"]')?.getAttribute('href') || '',
    r2: document.querySelector('a.card[href*="screens/r2.html"]')?.getAttribute('href') || '',
    r4: document.querySelector('a.card[href*="screens/r4.html"]')?.getAttribute('href') || '',
  }))()`);
  check(JSON.stringify(publicReferralHrefs) === JSON.stringify({
    r1: 'screens/r1.html?identity=member',
    r2: 'screens/r2.html?identity=member',
    r4: 'screens/r4.html?identity=member',
  }), `public index enumerates deterministic inviter R1/R2/R4 routes (got ${JSON.stringify(publicReferralHrefs)})`);
  await cdp.click('a[data-demo-route="member-referral"]');
  await cdp.waitFor(`location.pathname.endsWith('/r1.html') && document.body?.dataset.identityMode === 'member'`, 'index fresh member referral fixture');
  const r1 = await cdp.evaluate(`({ mode: AmplifonDemoStore.getState().identity.mode, name: AmplifonDemoStore.getState().identity.displaySalutation, progressEntries: document.querySelectorAll('[data-referral-progress-entry]').length })`);
  check(JSON.stringify(r1) === JSON.stringify({ mode: 'MEMBER', name: '王阿姨', progressEntries: 0 }), `fresh public R1 is deterministic MEMBER/王阿姨 and preserves the selected single-CTA reference (got ${JSON.stringify(r1)})`);
  await cdp.click('[data-nav="r2.html"]');
  await cdp.waitFor(`location.pathname.endsWith('/r2.html')`, 'R1 to R2');
  const inviterR2 = await cdp.evaluate(`(() => { const state = AmplifonDemoStore.getState(); return {
    mode: state.identity.mode,
    displayName: state.identity.displaySalutation,
    crmName: state.identity.crmCustomerName,
    poster: document.querySelector('[data-poster-name]')?.textContent.trim() || '',
    crmNameVisible: document.body.innerText.includes(state.identity.crmCustomerName || '__NONE__'),
  }; })()`);
  check(JSON.stringify(inviterR2) === JSON.stringify({ mode: 'MEMBER', displayName: '王阿姨', crmName: '王秀兰', poster: '王阿姨', crmNameVisible: false }), `index → R1 → R2 keeps inviter persona and CRM/display separation (got ${JSON.stringify(inviterR2)})`);
  await cdp.click('[data-back-control]');
  await cdp.waitFor(`location.pathname.endsWith('/r1.html')
    && document.readyState === 'complete'
    && document.documentElement.dataset.shellReady === 'true'
    && Boolean(window.AmplifonReferralDemo)`, 'R2 returns to initialized R1');
  await cdp.send('Page.navigate', { url: `${pageUrl('screens/me.html')}?identity=member` });
  await cdp.waitFor(`location.pathname.endsWith('/me.html') && document.body?.dataset.identityMode === 'member' && document.documentElement.dataset.shellReady === 'true'`, 'member Me progress entry');
  await cdp.click('[data-referral-progress-entry]');
  await cdp.waitFor(`location.pathname.endsWith('/r4.html')`, 'Me progress to R4');
  const inviterR4 = await cdp.evaluate(`({
    mode: AmplifonDemoStore.getState().identity.mode,
    name: AmplifonDemoStore.getState().identity.displaySalutation,
    privateVisible: Array.from(document.querySelectorAll('[data-member-private="referral-progress"]')).some((node) => !node.hidden && getComputedStyle(node).display !== 'none'),
    records: Array.from(document.querySelectorAll('[data-referral-record]')).filter((node) => !node.closest('[hidden]') && getComputedStyle(node).display !== 'none').length,
  })`);
  check(JSON.stringify(inviterR4) === JSON.stringify({ mode: 'MEMBER', name: '王阿姨', privateVisible: true, records: 1 }), `Me progress stays in the member-owned R4 view (got ${JSON.stringify(inviterR4)})`);

  // Direct public inviter entries must behave the same with fresh storage.
  await openFreshPublicIndex(cdp);
  await cdp.click('a.card[href*="screens/r2.html"]');
  await cdp.waitFor(`location.pathname.endsWith('/r2.html')`, 'index direct R2');
  const directR2 = await cdp.evaluate(`({ mode: AmplifonDemoStore.getState().identity.mode, poster: document.querySelector('[data-poster-name]')?.textContent.trim() || '', search: location.search })`);
  check(JSON.stringify(directR2) === JSON.stringify({ mode: 'MEMBER', poster: '王阿姨', search: '?identity=member' }), `fresh index direct R2 is inviter-owned (got ${JSON.stringify(directR2)})`);

  await openFreshPublicIndex(cdp);
  await cdp.click('a.card[href*="screens/r4.html"]');
  await cdp.waitFor(`location.pathname.endsWith('/r4.html')`, 'index direct R4');
  const directR4 = await cdp.evaluate(`({
    mode: AmplifonDemoStore.getState().identity.mode,
    search: location.search,
    stage: AmplifonDemoStore.getState().referral.currentStage,
    records: Array.from(document.querySelectorAll('[data-referral-record]')).filter((node) => !node.closest('[hidden]') && getComputedStyle(node).display !== 'none').length,
    advanceControls: document.querySelectorAll('[data-referral-advance]').length,
  })`);
  check(JSON.stringify(directR4) === JSON.stringify({ mode: 'MEMBER', search: '?identity=member', stage: 'CREATED', records: 1, advanceControls: 0 }), `fresh index direct R4 is a truthful member-owned waiting state without progression controls (got ${JSON.stringify(directR4)})`);

  // B. Invitee-owned public path: R2 preview enters R3 and stops there after local binding.
  await openFreshPublicIndex(cdp);
  await cdp.click('a.card[href*="screens/r2.html"]');
  await cdp.waitFor(`location.pathname.endsWith('/r2.html')`, 'fresh public inviter poster for invitee preview');
  await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
  await cdp.waitFor(`location.pathname.endsWith('/r3.html') && location.search === '?invitee=1' && AmplifonDemoStore.getState().referral.currentStage === 'VIEWED'`, 'fresh public invitee landing reaches VIEWED');
  await cdp.evaluate(`document.querySelector('[data-referral-phone]').value = ''`);
  await cdp.click('[data-referral-verify]');
  check((await cdp.evaluate(`document.querySelector('[data-referral-feedback]')?.textContent || ''`)).includes('联系门店'), 'fresh R3 invalid verification gives visible failure feedback');
  await cdp.evaluate(`document.querySelector('[data-referral-phone]').value = '8826'`);
  await cdp.click('[data-referral-verify]');
  await cdp.waitFor(`AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'fresh public invitee reaches BOUND');
  check((await cdp.evaluate(`AmplifonDemoStore.getState().referral.stages.map((entry) => entry.stage).join(',')`)) === 'SHARED,VIEWED,AUTHORIZED,BOUND', 'fresh R3 follows SHARED → VIEWED → AUTHORIZED → BOUND');
  const inviteeCompletion = await cdp.evaluate(`(() => ({
    mode: AmplifonDemoStore.getState().identity.mode,
    binding: AmplifonDemoStore.getState().identity.bindingStatus,
    r4Routes: Array.from(document.querySelectorAll('a[href], [data-nav]')).filter((node) => (node.getAttribute('href') || node.dataset.nav || '').split('?')[0].endsWith('r4.html')).length,
    privateProgress: Array.from(document.querySelectorAll('[data-referral-record], [data-member-private="referral-progress"]')).filter((node) => !node.closest('[hidden]') && getComputedStyle(node).display !== 'none').length,
    completionHref: document.querySelector('[data-referral-store-entry]')?.getAttribute('href') || '',
    completionVisible: !document.querySelector('[data-referral-bound-state]')?.hidden && getComputedStyle(document.querySelector('[data-referral-bound-state]')).display !== 'none',
    verifyControlsVisible: Array.from(document.querySelectorAll('[data-referral-phone], [data-referral-verify]')).some((node) => !node.hidden && !node.closest('[hidden]') && getComputedStyle(node).display !== 'none'),
  }))()`);
  check(inviteeCompletion.mode === 'INVITEE' && inviteeCompletion.binding === 'BOUND', `bound recipient remains INVITEE (got ${JSON.stringify(inviteeCompletion)})`);
  check(inviteeCompletion.r4Routes === 0 && inviteeCompletion.privateProgress === 0, `invitee R3 exposes no link or automatic path to inviter progress (got ${JSON.stringify(inviteeCompletion)})`);
  check(/^stores\.html\?flow=referral&invitee=LEAD-DEMO-001$/.test(inviteeCompletion.completionHref), `invitee receives the canonical referral store CTA (got ${JSON.stringify(inviteeCompletion.completionHref)})`);
  check(inviteeCompletion.completionVisible && !inviteeCompletion.verifyControlsVisible, `bound invitee sees the completion CTA instead of duplicate verification controls (got ${JSON.stringify(inviteeCompletion)})`);
  if (inviteeCompletion.completionHref) {
    await cdp.click('[data-referral-store-entry]');
    await cdp.waitFor(`!location.pathname.endsWith('/r3.html')`, 'invitee local completion route');
    check(!(await cdp.evaluate(`location.pathname.endsWith('/r4.html')`)), 'invitee completion never enters R4');
    check((await cdp.evaluate(`AmplifonDemoStore.getState().identity.mode`)) === 'INVITEE', 'invitee completion keeps INVITEE identity');
  }

  // GUEST / INVITEE direct R4 sees a native access state and zero relationship facts.
  for (const identity of ['guest', 'invitee']) {
    await cdp.send('Page.navigate', { url: `${pageUrl('screens/r4.html')}?identity=${identity}` });
    await cdp.waitFor(`document.body?.dataset.identityMode === ${JSON.stringify(identity)}`, `R4 ${identity} fixture`);
    const restricted = await cdp.evaluate(`(() => {
      const visible = (node) => { const style = getComputedStyle(node); const rect = node.getBoundingClientRect(); return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0; };
      const text = document.querySelector('.app-scroll')?.innerText || '';
      const controls = Array.from(document.querySelectorAll('[data-referral-advance]'));
      return {
        mode: AmplifonDemoStore.getState().identity.mode,
        privateVisible: Array.from(document.querySelectorAll('[data-member-private="referral-progress"]')).some(visible),
        records: Array.from(document.querySelectorAll('[data-referral-record]')).filter(visible).length,
        forbiddenFacts: ['REF-DEMO-001', 'MEM-WANG-001', '李伯伯', '+500', '已到店', '已测听', '已成交'].some((token) => text.includes(token)),
        accessVisible: Array.from(document.querySelectorAll('[data-referral-access]')).some(visible),
        verify: Boolean(document.querySelector('[data-referral-access] [data-verify-member]')),
        returnHref: document.querySelector('[data-referral-access] a[href]')?.getAttribute('href') || '',
        progressionControls: controls.length,
      };
    })()`);
    check(restricted.mode === identity.toUpperCase() && !restricted.privateVisible && restricted.records === 0 && !restricted.forbiddenFacts, `R4 ${identity} exposes zero inviter relationship facts (got ${JSON.stringify(restricted)})`);
    check(restricted.accessVisible && restricted.verify && /\.html(?:\?|$)/.test(restricted.returnHref) && restricted.progressionControls === 0, `R4 ${identity} exposes deterministic native verify/return controls only (got ${JSON.stringify(restricted)})`);
  }

  await cdp.send('Page.navigate', { url: `${pageUrl('screens/r4.html')}?identity=guest` });
  await cdp.waitFor(`document.body?.dataset.identityMode === 'guest'`, 'guest R4 verification fixture');
  await cdp.click('[data-referral-access] [data-verify-member]');
  await cdp.waitFor(`AmplifonDemoStore.getState().identity.mode === 'MEMBER'`, 'R4 local member verification');
  check((await visibleSummary(cdp, '[data-referral-record]')).length === 1, 'R4 local verification deterministically reveals one member-owned record');

  await cdp.evaluate(`(() => { const s = AmplifonDemoStore; s.reset(); s.setIdentity('MEMBER'); for (const stage of ['SHARED','VIEWED','AUTHORIZED','BOUND']) s.advance(stage); })()`);
  await cdp.waitFor(`document.body.innerText.includes('待测听')`, 'R4 canonical BOUND record');
  const r4Text = await cdp.evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
  check(/李叔叔 · 已购机.*\+30,000/.test(r4Text), `R4 first card matches the selected reference (got ${JSON.stringify(r4Text)})`);
  check(/周阿姨 · 已测听.*\+7,500 明日到账/.test(r4Text) && /陈伯伯 · 已绑定.*待测听/.test(r4Text), 'R4 renders the selected second and third cards without added annotations');
  check(!/60,000|累计获得推荐积分|历史演示|生产数据与到账状态|奖励规则/.test(r4Text), 'R4 omits extra summary, history, interface, and rule annotations');
  check((await visibleSummary(cdp, '[data-referral-record]')).length === 1, 'R4 renders exactly one DemoStore referral record');
  check((await visibleSummary(cdp, '[data-referral-history-record]')).length === 2, 'R4 keeps exactly two additional cards from the selected reference');

  await cdp.send('Page.navigate', { url: `${pageUrl('screens/stores.html')}?identity=member` });
  await cdp.waitFor(`document.body?.dataset.identityMode === 'member'`, 'member stores fixture');
  const initialSort = await cdp.evaluate(`({ pressed: document.querySelector('[data-distance-sort]')?.getAttribute('aria-pressed'), text: document.querySelector('[data-distance-sort]')?.textContent.trim() })`);
  check(JSON.stringify(initialSort) === JSON.stringify({ pressed: 'false', text: '距离近优先' }), `distance sort ARIA matches initial near-first order (got ${JSON.stringify(initialSort)})`);
  await cdp.click(`[data-store-card][data-store-id="${canonicalStoreId}"] [data-store-action="select"]`);
  const selected = await cdp.evaluate(`(() => { const s = AmplifonDemoStore.getState(); return { selected: s.store?.selectedStoreId, member: s.member.homeStoreId, referral: s.referral.storeId, scope: s.referral.orgScope }; })()`);
  check(Object.values(selected).every((value) => value === canonicalStoreId), `mobile select joins member/referral scope on ${canonicalStoreId} (got ${JSON.stringify(selected)})`);
  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  check((await cdp.evaluate(`document.querySelector('[data-dashboard-root]')?.dataset.currentNode`)) === canonicalStoreId, 'PC store dashboard uses the same selected canonical store ID');

  await cdp.navigate('home.html', MOBILE_390);
  const currentTab = await cdp.evaluate(`document.querySelector('[aria-current]')?.getAttribute('aria-current') || ''`);
  check(currentTab === 'page', `active mobile tab exposes aria-current="page" (got ${JSON.stringify(currentTab)})`);
  await cdp.navigate('me.html', MOBILE_390);
  const gearVisible = await cdp.evaluate(`(() => { const n = document.querySelector('.gear'); if (!n) return false; const r = n.getBoundingClientRect(); return getComputedStyle(n).display !== 'none' && r.width > 0 && r.height > 0; })()`);
  check(!gearVisible, 'Section 1 me page keeps the non-Figma settings control out of the rendered page');

  await cdp.navigate('hearing-test.html', MOBILE_390);
  await cdp.click('[data-hearing-start]');
  await cdp.evaluate(`document.querySelector('[data-hearing-answer="2"]').click()`);
  const hearingSelected = await cdp.evaluate(`({ on: document.querySelector('[data-hearing-answer="2"]').classList.contains('on'), pressed: document.querySelector('[data-hearing-answer="2"]').getAttribute('aria-pressed') })`);
  check(hearingSelected.on && hearingSelected.pressed === 'true', `hearing answer exposes a reachable selected visual/ARIA state (got ${JSON.stringify(hearingSelected)})`);
  await wait(180);
} catch (error) {
  failures.push(`browser cross-task runtime: ${error.stack || error.message}`);
} finally {
  await cdp.close();
}

assert.equal(failures.length, 0, `Final cross-task violations (${failures.length}):\n${failures.map((failure) => `- ${failure}`).join('\n')}`);
console.log('PASS final cross-task identity, referral, hierarchy, store-ID, accessibility, and documentation contracts');
