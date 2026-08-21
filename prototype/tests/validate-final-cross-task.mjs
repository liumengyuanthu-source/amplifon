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
check(/data-nav="r4\.html"/.test(r1Html) && !/data-nav="r3\.html"/.test(r1Html), 'R1 progress goes to R4');
check(/r3\.html\?invitee=1/.test(indexHtml), 'public index R3 entry uses the invitee fixture');
check(/r3\.html\?invitee=1/.test(readme), 'README R3 entry uses the invitee fixture');
check(/r3\.html\?invitee=1/.test(r2Html), 'R2 invitee link uses the invitee fixture');
check(/R3[^\n<]*(受邀|好友打开)/.test(indexHtml) && /R4[^\n<]*邀请进度/.test(indexHtml), 'public index labels R3/R4 by their actual roles');
check(/R3[^\n]*(受邀|好友打开)/.test(readme) && /R4[^\n]*邀请进度/.test(readme), 'README labels R3/R4 by their actual roles');

for (const forbidden of ['李叔叔', '周阿姨', '陈伯伯', '+30,000', '+7,500']) {
  check(!r4Html.includes(forbidden), `R4 has no second hard-coded fact: ${forbidden}`);
}
check(!/<div class="card item">/.test(r4Html), 'R4 contains no static referral record cards beside the DemoStore renderer');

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
check(/\.gear\{[^}]*width:44px[^}]*height:44px/.test(meHtml), 'me settings target is at least 44 × 44 px');
check(/class="gear"[^>]*data-support-fallback/.test(meHtml), 'me settings control has a real local fallback action');
check(!/<div class="support">[\s\S]*?<small>/.test(meHtml), 'me support caption does not use a small element');
check(/data-distance-sort aria-pressed="false"/.test(storesHtml), 'distance sort initial ARIA state matches near-first ordering');
check(!/\/\* 4\) 测听答题 \*\/[\s\S]*?data-hearing-answer[\s\S]*?\/\* 5\)/.test(runtime), 'hearing selected-state handling is not an unreachable delegated branch');
check(/file: 'products\.html'[^\n]*title: '我的产品'/.test(manifest), 'products manifest title is 我的产品');
check(/<b>我的产品<\/b><span>products<\/span>/.test(indexHtml), 'public products label is 我的产品');
check(/<b>产品详情<\/b><span>product-detail<\/span>/.test(indexHtml), 'public product detail label is 产品详情');
check(/19 条/.test(implementationPlan) && /73 张/.test(implementationPlan) && /Gate G/.test(implementationPlan), 'implementation plan uses 19 edges, 73 shots, and Gate G');

function pageUrl(relativePath) {
  return pathToFileURL(path.join(root, relativePath)).href;
}

async function visibleSummary(cdp, selector) {
  return cdp.evaluate(`(() => Array.from(document.querySelectorAll(${JSON.stringify(selector)})).filter((node) => {
    const style = getComputedStyle(node); const rect = node.getBoundingClientRect();
    return !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  }).map((node) => ({ tag: node.tagName, text: node.textContent.replace(/\\s+/g, ' ').trim(), href: node.getAttribute('href'), field: node.dataset.productField || '', productId: node.dataset.productId || '' })))()`);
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

  await cdp.send('Page.navigate', { url: pageUrl('index.html') });
  await cdp.waitFor(`document.querySelector('a[data-demo-route="member-referral"]')`, 'public member referral route');
  await cdp.evaluate(`localStorage.clear()`);
  await cdp.click('a[data-demo-route="member-referral"]');
  await cdp.waitFor(`location.pathname.endsWith('/r1.html') && document.body?.dataset.identityMode === 'member'`, 'index fresh member referral fixture');
  const r1 = await cdp.evaluate(`({ mode: AmplifonDemoStore.getState().identity.mode, name: AmplifonDemoStore.getState().identity.displaySalutation, progress: document.querySelector('[data-referral-summary]')?.closest('[data-nav]')?.dataset.nav || '' })`);
  check(JSON.stringify(r1) === JSON.stringify({ mode: 'MEMBER', name: '王阿姨', progress: 'r4.html' }), `fresh public R1 is deterministic MEMBER/王阿姨 and progress targets R4 (got ${JSON.stringify(r1)})`);
  await cdp.click('[data-nav="r2.html"]');
  await cdp.waitFor(`location.pathname.endsWith('/r2.html')`, 'R1 to R2');
  await cdp.click('[data-invitee-demo-link]');
  await cdp.waitFor(`location.pathname.endsWith('/r3.html') && location.search === '?invitee=1' && AmplifonDemoStore.getState().referral.currentStage === 'VIEWED'`, 'fresh public invitee landing reaches VIEWED');
  await cdp.click('[data-referral-verify]');
  check((await cdp.evaluate(`document.querySelector('[data-referral-feedback]')?.textContent || ''`)).includes('联系门店'), 'fresh R3 invalid verification gives visible failure feedback');
  await cdp.evaluate(`document.querySelector('[data-referral-phone]').value = '8826'`);
  await cdp.click('[data-referral-verify]');
  await cdp.waitFor(`AmplifonDemoStore.getState().referral.currentStage === 'BOUND'`, 'fresh public invitee reaches BOUND');
  check((await cdp.evaluate(`AmplifonDemoStore.getState().referral.stages.map((entry) => entry.stage).join(',')`)) === 'SHARED,VIEWED,AUTHORIZED,BOUND', 'fresh R3 follows SHARED → VIEWED → AUTHORIZED → BOUND');

  await cdp.send('Page.navigate', { url: `${pageUrl('screens/r4.html')}?identity=member` });
  await cdp.waitFor(`document.body?.dataset.identityMode === 'member'`, 'member R4');
  await cdp.evaluate(`(() => { const s = AmplifonDemoStore; s.reset(); s.setIdentity('MEMBER'); for (const stage of ['SHARED','VIEWED','AUTHORIZED','BOUND','ARRIVED','TESTED','PURCHASED']) s.advance(stage); s.issueReferralReward(500); })()`);
  await cdp.waitFor(`document.body.innerText.includes('+500')`, 'R4 dynamic reward');
  const r4Text = await cdp.evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
  check(!/李叔叔|周阿姨|陈伯伯|30,000|7,500/.test(r4Text), 'R4 full rendered page contains no unknown person/reward facts');
  check((await visibleSummary(cdp, '[data-referral-record]')).length === 1, 'R4 renders exactly one DemoStore referral record');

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
  const gear = await cdp.evaluate(`(() => { const n = document.querySelector('.gear'); const r = n?.getBoundingClientRect(); return { width:r?.width, height:r?.height, tag:n?.tagName, fallback:n?.dataset.supportFallback || '' }; })()`);
  check(gear.width >= 44 && gear.height >= 44 && gear.tag === 'BUTTON' && gear.fallback, `me settings is a real 44px local fallback button (got ${JSON.stringify(gear)})`);
  await cdp.click('.gear');
  check((await visibleSummary(cdp, '[data-support-dialog]')).length === 1, 'me settings local fallback opens a visible dialog');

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
