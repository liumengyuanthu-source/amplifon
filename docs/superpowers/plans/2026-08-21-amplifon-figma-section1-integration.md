# Amplifon Figma Section 1 Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 Figma Section 1 的最新小程序与双视角 PC 看板设计落入现有 Amplifon HTML 可点击原型，保持 Phase 1 业务边界、统一演示状态、完整点击链、移动真机适配和 GitHub Pages 可验收性。

**Architecture:** 保留现有静态 HTML、共享 CSS、原生 JavaScript、Node 静态验证器和 Chrome/CDP 运行时验证架构。新增独立 Figma 主题层、语义资产映射、统一身份/商城/转介绍状态及埋点层；页面按业务域分批更新，既有 `prototype-shell` 继续负责固定首尾、返回、400 客服和桌面手机框。

**Tech Stack:** HTML5、CSS3、原生 JavaScript、localStorage 演示状态、Node.js `assert` 验证器、Chrome DevTools Protocol、GitHub Pages。

**Spec:** `prototype/docs/figma-section1-integration-design.md`

## Global Constraints

- Figma Section 1 是视觉事实源；Phase 1 范围、真实系统能力和统一演示状态优先于 Figma 示例数据。
- 移动页面固定 19 个，PC 页面固定 10 个；本轮重点更新 19 个移动页面和 `dashboard.html`、`dashboard_store.html`。
- 正式首页只实现 Figma `首页-1`；不得显示下次预约日期、预约时间或预约同步成功态。
- 门店预约、家庭协同、真实支付、真实分享、真实地图、真实电话、自动规则引擎和定期推送不在本期。
- 不在范围内的意图统一引导“联系门店”“查找门店”或“400 客服”。
- Figma 375px 为设计基准；必须支持 320–430px，重点验收 375、390、430，另验收 125% 字体。
- 移动核心正文计算字号至少 14px；紧凑标签至少 12px；触控目标至少 44×44px。
- PC 打开移动页面时保持 390×844 手机框和中部拖动；移动真机使用原生滚动。
- PC 看板保持 1440×900 桌面布局；总部视角严格按大区、区域、城市、门店逐级下钻，门店视角只看授权范围。
- `demo-store.js` 是会员、积分、商城和转介绍演示状态的唯一事实源；视觉层不得创建第二套状态。
- 所有图片、SVG、CSS 和 JavaScript 必须本地化；公开包不得含外部 URL、访问凭据、商业报价或 Figma 临时签名链接。
- 真实接口依赖的测试标记为“接口联调后验收”，不得作为本地 PASS。
- 每个任务必须先取得失败测试证据，再实施最小改动、复跑 focused tests、复跑受影响回归并独立提交。

---

## File Structure

### New files

- `prototype/shared/figma-section1.css`：Figma Section 1 颜色、字体、间距、圆角、卡片、按钮、表单和页面级布局；不承载业务状态。
- `prototype/shared/figma-state.js`：三种首页身份、界面绑定、商城 UI 状态和事件渲染；只通过 `AmplifonDemoStore` 读写业务状态。
- `prototype/shared/analytics-demo.js`：本地埋点记录、查询和 PC 演示消费接口；不发出网络请求。
- `prototype/assets/figma-section1/`：经语义重命名并去重的本地 Figma 资产。
- `prototype/assets/figma-section1/source-map.json`：语义文件名、Figma 页面、节点、原始 UUID 和 SHA-256 的追溯清单。
- `prototype/tests/validate-figma-source.mjs`：设计变量、资产、本地来源和过期首页排除验证。
- `prototype/tests/validate-identity-states.mjs`：游客、会员、受邀新客三态浏览器验证。
- `prototype/tests/validate-commerce-runtime.mjs`：商城 SKU、余额、地址和兑换闭环验证。
- `prototype/tests/validate-referral-runtime.mjs`：四种分享、受邀验证、阶段推进、奖励与埋点验证。
- `prototype/tests/validate-dashboard-drilldown.mjs`：总部/门店权限、无跳级下钻和移动/PC 状态一致性验证。
- `prototype/tests/validate-figma-responsive.mjs`：375/390/430、125%、关键视觉几何和截图验证。
- `prototype/docs/brd-phase1.md`：页面、场景、业务规则和范围边界。
- `prototype/docs/frontend-backend-contract.md`：接口、事件、错误码、字段及联调 Gate。
- `prototype/docs/field-mapping.md`：已有、映射、新增、Owner 和接口依赖的字段级清单。
- `prototype/docs/test-cases.md`：本地可验收与接口联调后验收的测试用例。
- `prototype/docs/figma-traceability.md`：Figma 节点、资产、HTML 页面、状态和证据映射。

### Existing files to modify

- `prototype/shared/demo-store.js`：扩展身份、会员、门店、产品、商城、转介绍、奖励和事件状态；保持现有 API 兼容。
- `prototype/shared/contracts.js`：定义状态枚举、实体字段和 mock endpoint 契约。
- `prototype/shared/mock-api.js`：增加确定性成功/失败响应和接口名分派。
- `prototype/shared/prototype-runtime.js`：通用导航、听力测试、门店动作和页面状态绑定。
- `prototype/shared/prototype-shell.css`、`prototype/shared/prototype-shell.js`：与新主题协作，保持固定首尾、返回、400、弹层焦点和 PC 拖动。
- `prototype/shared/referral-demo.js`：四种分享方式、焦点闭环和分享埋点。
- `prototype/shared/ops-runtime.js`、`prototype/shared/ops-delivery.css`：PC 总部/门店视角和下钻视觉。
- `prototype/shared/page-manifest.js`：保持 19+10 页面库存，补充 Figma 节点和 source level 元数据。
- `prototype/screens/*.html`：更新 19 个移动页面和 2 个核心 PC 看板的视觉、语义标记和交互入口。
- `prototype/tests/run-all.mjs`：加入所有新验证器，保持 transcript 每次刷新。
- `prototype/tests/validate-business-runtime.mjs`：删除旧预约首页断言，改为无预约服务卡和身份状态断言。
- `prototype/tests/validate-click-chains.mjs`、`validate-responsive.mjs`、`validate-inventory.mjs`：扩展新链路、视口和资产验证。
- `prototype/index.html`、`prototype/README.md`、`prototype/artifacts/verification-report.md`：更新入口、版本、演示路线、验证状态和线上结果。

---

### Task 1: Lock Figma Sources, Tokens, and Local Assets

**Files:**
- Create: `prototype/assets/figma-section1/source-map.json`
- Create: `prototype/shared/figma-section1.css`
- Create: `prototype/tests/validate-figma-source.mjs`
- Modify: `prototype/shared/page-manifest.js`
- Modify: `prototype/tests/run-all.mjs`
- Copy into: `prototype/assets/figma-section1/`

**Interfaces:**
- Consumes: Figma file `0wftIrol23XE2l6vcpYQok`, Section `2813:4527`, archived files under `/Users/christinaliu/Documents/Amplifon/outputs/figma-section1-20260821/raw-assets/`.
- Produces: CSS variables under `:root`; `window.AMPLIFON_PAGE_MANIFEST[*].figmaNode`; local semantic assets; JSON records `{file, page, nodeId, sourceUuid, sha256}`.

- [ ] **Step 1: Write the failing source validator**

```js
const requiredTokens = {
  '--figma-brand': '#C8192E',
  '--figma-action': '#D32F2F',
  '--figma-text': '#1C1B1B',
  '--figma-muted': '#9A9A9A',
  '--figma-rose': '#FFF1F2',
  '--figma-border': '#EAE9E8',
  '--figma-success': '#1E855C',
  '--figma-gold': '#B87010',
};
assert.equal(sourceMap.sectionNode, '2813:4527');
assert.equal(sourceMap.assets.length, 9);
assert.doesNotMatch(JSON.stringify(sourceMap), /https?:|figmausercontent|X-Amz-/i);
for (const [name, value] of Object.entries(requiredTokens)) {
  assert.match(css, new RegExp(`${name}:\\s*${value}`, 'i'));
}
assert.doesNotMatch(homeHtml, /首页-2|下一次预约|预约时间/);
```

- [ ] **Step 2: Run the source validator and capture RED**

Run: `node prototype/tests/validate-figma-source.mjs`

Expected: FAIL because the theme, semantic asset map, and Figma manifest metadata do not exist.

- [ ] **Step 3: Copy and rename the selected Figma assets**

```text
fafb7562-5e2c-4e7c-9f48-4f239be425af.png -> amplifon-logo.png
b2ebd10f-1a69-403b-803e-f8eee336b8bd.png -> home-service-hero.png
f966ef1c-6f47-4f7a-980c-1c72928b2d99.png -> benefits-gift.png
01d2e167-68db-473d-ae91-fece1a57dfa2.png -> member-avatar.png
1c278652-0833-4d11-8ce9-80ab38f2481f.svg -> store-map.svg
5023e82e-c2be-4b87-ac55-5feb7d02b26d.png -> mall-drybox.png
063cd411-cb12-451c-9877-c990c56745d6.png -> product-card.png
781303a3-2167-4cf9-8210-b993df64be05.png -> product-device.png
fb08e6d6-504c-4164-94e9-59bb28c1ae47.svg -> referral-sound-art.svg
```

Use a checked copy loop that refuses missing sources and records SHA-256 values. Do not copy status-bar icons; browser/system chrome remains HTML/CSS, and repeated interface icons remain inline accessible SVG.

- [ ] **Step 4: Add exact design tokens and component primitives**

```css
:root {
  --figma-brand:#C8192E;
  --figma-action:#D32F2F;
  --figma-text:#1C1B1B;
  --figma-muted:#9A9A9A;
  --figma-rose:#FFF1F2;
  --figma-border:#EAE9E8;
  --figma-success:#1E855C;
  --figma-gold:#B87010;
  --figma-page-pad:20px;
  --figma-card-radius:20px;
  --figma-small-radius:12px;
  --figma-control-min:44px;
}
.f-card{border:1px solid var(--figma-border);border-radius:var(--figma-card-radius);background:#fff}
.f-button{min-height:var(--figma-control-min);border-radius:9999px;font:700 15px/1.2 inherit}
```

- [ ] **Step 5: Add Figma node metadata to the manifest**

```js
{ file: 'home.html', kind: 'mobile', title: '首页', backTarget: '../index.html', screenId: 'MP-HOME-01', figmaNode: '2801:24', sourceLevel: 'node-context' }
{ file: 'mall-address.html', kind: 'mobile', title: '收货地址', backTarget: 'mall-confirm.html', screenId: 'MP-MALL-ADDRESS-01', figmaNode: '2831:3704', sourceLevel: 'section-overview' }
```

Use `node-context` for 15 implemented mobile frames with full context, `section-overview` for address/R2/R3/R4 and the two dashboards, and `existing-verified` for the remaining 8 PC pages. The stale appointment frame `2807:1892` is recorded only in `source-map.json.excludedFrames`.

- [ ] **Step 6: Run focused GREEN and inventory regression**

Run: `node prototype/tests/validate-figma-source.mjs`

Expected: PASS 9 semantic assets; PASS 8 design tokens; PASS stale appointment frame excluded.

Run: `node prototype/tests/validate-inventory.mjs`

Expected: PASS 19 mobile, 10 PC, broken links 0, external URLs 0.

- [ ] **Step 7: Add the validator to the total chain and commit**

```js
const validators = [
  'validate-publication-safety.mjs',
  'validate-outbound-scanner.mjs',
  'validate-figma-source.mjs',
  // existing validators follow
];
```

```bash
git add prototype/assets/figma-section1 prototype/shared/figma-section1.css prototype/shared/page-manifest.js prototype/tests/validate-figma-source.mjs prototype/tests/run-all.mjs
git commit -m "feat: add Figma Section 1 design sources"
```

### Task 2: Establish the Unified Identity and Business State Contract

**Files:**
- Create: `prototype/shared/figma-state.js`
- Create: `prototype/shared/analytics-demo.js`
- Create: `prototype/tests/validate-identity-states.mjs`
- Modify: `prototype/shared/demo-store.js`
- Modify: `prototype/shared/contracts.js`
- Modify: `prototype/shared/mock-api.js`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: existing `AmplifonDemoStore.getState()`, `redeemPoints()`, `addPoints()`, `advance()`, `reset()`.
- Produces: `setIdentity(mode)`, `verifyMember()`, `track(eventName,payload)`, `getEvents()`, `getDisplayIdentity()`; state schema version `amplifon-demo-state-v2`.

- [ ] **Step 1: Write a Node contract test for state fields and enums**

```js
assert.deepEqual(contracts.identityModes, ['GUEST', 'MEMBER', 'INVITEE']);
assert.deepEqual(contracts.bindingStatuses, ['UNBOUND', 'PENDING_VERIFICATION', 'BOUND']);
assert.deepEqual(contracts.referralStages, ['CREATED', 'SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND', 'ARRIVED', 'TESTED', 'PURCHASED']);
assert.equal(state.identity.wechatNickname, '上善若水');
assert.equal(state.identity.crmCustomerName, null);
assert.equal(state.identity.displaySalutation, '上善若水');
```

Put these assertions in `validate-identity-states.mjs`; load scripts in a VM for pure contract checks, then use Chrome for DOM state checks after Task 4.

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-identity-states.mjs`

Expected: FAIL because identity modes, version 2 storage, analytics API, and setters do not exist.

- [ ] **Step 3: Define the versioned default state without breaking current methods**

```js
return {
  schemaVersion: 2,
  identity: {
    mode: 'GUEST',
    wechatNickname: '上善若水',
    crmCustomerName: null,
    displaySalutation: '上善若水',
    bindingStatus: 'UNBOUND',
    referralInviterId: null,
  },
  member: { memberId: null, tierCode: null, tierLabel: null, homeStoreId: null },
  points: { availableBalance: 1260, pendingAmount: 7500, transactions: [] },
  mall: { selectedSku: 'SKU-DRYBOX-001', orders: [], addressId: 'ADDR-DEMO-01' },
  referral: { referralId: 'REF-DEMO-001', inviterMemberId: 'MEM-WANG-001', inviteeLeadId: null, currentStage: 'CREATED', stages: [], rewardStatus: 'NOT_ELIGIBLE' },
  analytics: { events: [] },
};
```

Migration rule: when the old v1 key exists, merge only compatible points/orders/referral arrays into v2 and preserve the 1,260 starting demo balance after `reset()`.

- [ ] **Step 4: Implement identity and analytics APIs**

```js
setIdentity: function (mode) { /* replace identity/member with one of the three deterministic fixtures; emit */ },
verifyMember: function () { /* GUEST or INVITEE -> MEMBER, preserve referralInviterId for invitee */ },
track: function (eventName, payload) { /* append local event with eventId, occurredAt, screenId and entity ids */ },
getDisplayIdentity: function () { return { ...state.identity, tierLabel: state.member.tierLabel }; }
```

`analytics-demo.js` exposes `window.AmplifonAnalytics.track()` and delegates to the store. It must never call `fetch`, `XMLHttpRequest`, `sendBeacon`, WebSocket or external image pixels.

- [ ] **Step 5: Add deterministic mock endpoints and errors**

```js
const handlers = {
  'identity.verify': (payload) => payload.phoneLast4 === '8826'
    ? { ok:true, memberId:'MEM-WANG-001' }
    : { ok:false, error:{ code:'MEMBER_NOT_FOUND', message:'未找到会员，请联系门店' } },
  'store.intent': (payload) => ({ ok:true, intentId:'INTENT-DEMO-001', storeId:payload.storeId }),
  'referral.bind': (payload) => ({ ok:true, referralId:'REF-DEMO-001', leadId:'LEAD-DEMO-001' }),
};
```

Keep `request(name,payload,{delay})`; unknown names resolve `{ok:false,error:{code:'MOCK_ROUTE_NOT_FOUND'}}`.

- [ ] **Step 6: Run focused GREEN and existing business regression**

Run: `node prototype/tests/validate-identity-states.mjs`

Expected: PASS state schema, identity fixtures, analytics local-only, mock errors.

Run: `node prototype/tests/validate-business-runtime.mjs`

Expected: PASS current mall/referral/store flows before their visual updates.

- [ ] **Step 7: Commit**

```bash
git add prototype/shared/demo-store.js prototype/shared/contracts.js prototype/shared/mock-api.js prototype/shared/figma-state.js prototype/shared/analytics-demo.js prototype/tests/validate-identity-states.mjs prototype/tests/run-all.mjs
git commit -m "feat: add unified member and journey state"
```

### Task 3: Integrate the Figma Theme with the Shared Mobile Shell

**Files:**
- Modify: `prototype/shared/prototype-shell.css`
- Modify: `prototype/shared/prototype-shell.js`
- Modify: `prototype/shared/mobile-fix.css`
- Modify: `prototype/tests/validate-mobile-contract.mjs`
- Modify: `prototype/tests/validate-shell-runtime.mjs`

**Interfaces:**
- Consumes: tokens in `figma-section1.css`, manifest `kind`, existing `.app-shell/.app-header/.app-scroll/.app-footer` structure.
- Produces: `data-shell-ready`, `data-current-tab`, accessible shared five-tab nav, header title/back geometry, support dialog focus contract.

- [ ] **Step 1: Add failing static shell assertions**

```js
assert.equal(countMatches(html, /figma-section1\.css/g), 1, `${page.file} theme singleton`);
assert.match(html, /class="[^"]*app-header[^"]*"/);
assert.match(shellCss, /--figma-page-pad/);
assert.doesNotMatch(mobileFixCss, /\.tabbar\s*\{[^}]*position:\s*fixed\s*!important/s);
```

The last assertion removes the old competing native `fixed!important` rule; the grid shell owns fixed placement.

- [ ] **Step 2: Extend runtime tests and capture RED**

```js
check(await cdp.evaluate("document.documentElement.dataset.shellReady === 'true'"), 'shell ready marker');
check(await cdp.evaluate("getComputedStyle(document.querySelector('.app-header')).position") === 'relative', 'header occupies grid row');
check(await cdp.evaluate("document.querySelectorAll('.app-footer [data-tab-target]').length") === 5, 'five shared tabs');
```

Run: `node prototype/tests/validate-mobile-contract.mjs && node prototype/tests/validate-shell-runtime.mjs`

Expected: FAIL on missing theme link/shared tab metadata and competing tabbar rule.

- [ ] **Step 3: Normalize the shell once per mobile page**

```js
function markReady(shell) {
  shell.dataset.shellReady = 'true';
  document.documentElement.dataset.shellReady = 'true';
}
function currentTabTarget(file) {
  return ['home.html','service.html','code.html','benefits.html','me.html'].includes(file) ? file : null;
}
```

Keep existing history fallback, pointer drag threshold, focus trap, Escape close and invoker focus restore. Do not inject shell behavior into manifest entries with `kind !== 'mobile'`.

- [ ] **Step 4: Make shell geometry token-driven**

```css
.app-shell{height:100dvh;background:var(--figma-page,#F7F4F2)}
.app-header{padding-top:env(safe-area-inset-top,0px);background:rgba(247,244,242,.96)}
.app-footer{padding-bottom:env(safe-area-inset-bottom,0px);background:#fff}
.app-scroll{padding-bottom:var(--page-scroll-tail,20px);overscroll-behavior-y:contain}
.app-back,.support-fab,[data-tab-target]{min-width:44px;min-height:44px}
```

- [ ] **Step 5: Run GREEN at mobile, desktop-stage and focus states**

Run: `node prototype/tests/validate-mobile-contract.mjs`

Expected: PASS 19 theme/shell singleton contracts.

Run: `node prototype/tests/validate-shell-runtime.mjs`

Expected: PASS 390×844 desktop stage, drag/reset, native mobile, focus trap/restore and manifest gating.

- [ ] **Step 6: Commit**

```bash
git add prototype/shared/prototype-shell.css prototype/shared/prototype-shell.js prototype/shared/mobile-fix.css prototype/tests/validate-mobile-contract.mjs prototype/tests/validate-shell-runtime.mjs
git commit -m "feat: align the mobile shell to Figma Section 1"
```

### Task 4: Rebuild the Five Primary Mobile Pages and Three Home Identities

**Files:**
- Modify: `prototype/screens/home.html`
- Modify: `prototype/screens/service.html`
- Modify: `prototype/screens/code.html`
- Modify: `prototype/screens/benefits.html`
- Modify: `prototype/screens/me.html`
- Modify: `prototype/shared/figma-state.js`
- Modify: `prototype/shared/prototype-runtime.js`
- Modify: `prototype/tests/validate-identity-states.mjs`
- Modify: `prototype/tests/validate-me-experience.mjs`
- Modify: `prototype/tests/validate-business-runtime.mjs`

**Interfaces:**
- Consumes: `AmplifonDemoStore.setIdentity(mode)`, `getDisplayIdentity()`, `AmplifonAnalytics.track()` and shared shell.
- Produces: `[data-identity-mode]`, `[data-display-salutation]`, `[data-member-private]`, `[data-verify-member]`, stable primary-page selectors.

- [ ] **Step 1: Add browser RED tests for the three identities**

```js
await cdp.navigate('home.html?identity=guest', MOBILE_390);
check((await bodyText(cdp)).includes('上善若水'), 'guest nickname');
check(!(await bodyText(cdp)).includes('金卡会员'), 'guest private tier hidden');
check(!(await bodyText(cdp)).includes('下一次预约'), 'appointment copy absent');

await cdp.navigate('home.html?identity=member', MOBILE_390);
check((await bodyText(cdp)).includes('王阿姨'), 'member salutation');
check(await visible(cdp, '[data-member-private="points"]'), 'member points visible');

await cdp.navigate('home.html?identity=invitee', MOBILE_390);
check((await bodyText(cdp)).includes('王阿姨邀请'), 'inviter context');
check(await visible(cdp, '[data-verify-member]'), 'invitee verification');
```

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-identity-states.mjs`

Expected: FAIL because home does not render the three approved identity states.

- [ ] **Step 3: Replace the home page structure with 首页-1**

```html
<section class="f-home-identity" data-identity-summary>
  <img src="../assets/figma-section1/amplifon-logo.png" alt="Amplifon 安湃声">
  <h1>您好，<span data-display-salutation></span></h1>
</section>
<section class="f-card f-service-card" data-home-service-card>
  <img src="../assets/figma-section1/home-service-hero.png" alt="门店听力服务">
  <h2>联系门店，安排服务</h2>
  <a class="f-button" href="stores.html">查看门店</a>
</section>
```

Add referral and points cards below. Do not include date/time fields, “下一次预约”, “预约提醒”, calendar icons or appointment status.

- [ ] **Step 4: Update service, code, benefits and me**

Use Figma hierarchy and stable targets:

```html
<a data-hearing-entry href="hearing-test.html">听力测试</a>
<a data-products-entry href="products.html">我的产品</a>
<a data-store-entry href="stores.html">寻找门店</a>
<img data-member-qr src="../assets/demo-qr.svg" alt="演示会员二维码">
<span data-tier-label></span>
<span data-demo-balance></span>
```

`me.html` retains 12 modules and 17 as-is icon symbols, removes small secondary captions, and maps out-of-scope modules to `data-support-fallback`.

- [ ] **Step 5: Bind query-driven demo identity without changing production semantics**

```js
const params = new URLSearchParams(location.search);
const fixture = params.get('identity');
if (['guest','member','invitee'].includes(fixture)) store.setIdentity(fixture.toUpperCase());
renderIdentity(store.getDisplayIdentity());
```

This query parameter is a prototype-only fixture switch and must be disclosed in documentation. Normal navigation preserves localStorage identity.

- [ ] **Step 6: Run focused GREEN**

Run: `node prototype/tests/validate-identity-states.mjs`

Expected: PASS guest/member/invitee display and privacy.

Run: `node prototype/tests/validate-me-experience.mjs`

Expected: PASS 12 modules, 17 icons, no secondary captions, six service fallbacks.

Run: `node prototype/tests/validate-business-runtime.mjs`

Expected: PASS home service card without appointment data, home→me, and 400 fallback.

- [ ] **Step 7: Commit**

```bash
git add prototype/screens/home.html prototype/screens/service.html prototype/screens/code.html prototype/screens/benefits.html prototype/screens/me.html prototype/shared/figma-state.js prototype/shared/prototype-runtime.js prototype/tests/validate-identity-states.mjs prototype/tests/validate-me-experience.mjs prototype/tests/validate-business-runtime.mjs
git commit -m "feat: rebuild Figma primary mobile experience"
```

### Task 5: Rebuild Hearing, Store, and Product Service Journeys

**Files:**
- Modify: `prototype/screens/hearing-test.html`
- Modify: `prototype/screens/stores.html`
- Modify: `prototype/screens/store-detail.html`
- Modify: `prototype/screens/products.html`
- Modify: `prototype/screens/product-detail.html`
- Modify: `prototype/shared/prototype-runtime.js`
- Modify: `prototype/tests/validate-click-chains.mjs`
- Modify: `prototype/tests/validate-business-runtime.mjs`

**Interfaces:**
- Consumes: `AmplifonMockApi.request('store.intent', payload)`, `AmplifonAnalytics.track()`.
- Produces: `data-hearing-step`, `data-hearing-result`, `data-store-id`, `data-store-action`, `data-product-id`, `data-service-recommendation`.

- [ ] **Step 1: Add failing click and content contracts**

```js
const requiredEdges = [
  ['service.html','hearing-test.html'],
  ['service.html','stores.html'],
  ['service.html','products.html'],
  ['stores.html','store-detail.html'],
  ['products.html','product-detail.html'],
  ['product-detail.html','store-detail.html'],
];
assert.doesNotMatch(storeDetail, /预约成功|立即预约|创建预约/);
assert.match(productDetail, /建议本月做一次清洁保养/);
assert.match(productDetail, /href="store-detail\.html"/);
```

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-click-chains.mjs && node prototype/tests/validate-business-runtime.mjs`

Expected: FAIL on the expanded edges or Figma-specific service states.

- [ ] **Step 3: Implement the 3-question hearing flow**

```js
const questions = [
  { id:'HEAR-Q1', text:'在安静环境中，您是否常需要别人重复？' },
  { id:'HEAR-Q2', text:'看电视时，音量是否常被家人认为偏大？' },
  { id:'HEAR-Q3', text:'多人交谈时，您是否较难听清？' },
];
```

Each answer advances locally; completion records `hearing_test_complete`. Result language says “仅供听力健康参考，不构成医学诊断” and offers “查找门店” and “400 客服”.

- [ ] **Step 4: Implement store list and detail**

Use `store-map.svg`; city filter and distance order alter local display. Actions:

```html
<button data-store-action="phone" data-store-id="STORE-XH-001">联系门店</button>
<button data-store-action="navigation" data-store-id="STORE-XH-001">查看位置</button>
<button data-store-action="select" data-store-id="STORE-XH-001">设为服务门店</button>
```

Page copy must say “本期不新增预约；如需安排服务，请直接联系门店”。

- [ ] **Step 5: Implement products and maintenance recommendation**

Use `product-card.png` and `product-device.png`. Render model/serial/warranty/store fields from the store; unknown values show `待 IT 接口确认`. The cleaning recommendation CTA links to `store-detail.html`; no calendar or appointment action.

- [ ] **Step 6: Run GREEN**

Run: `node prototype/tests/validate-click-chains.mjs`

Expected: PASS expanded service/store/product edges.

Run: `node prototype/tests/validate-business-runtime.mjs`

Expected: PASS hearing result, store contact/select feedback, and maintenance→store.

- [ ] **Step 7: Commit**

```bash
git add prototype/screens/hearing-test.html prototype/screens/stores.html prototype/screens/store-detail.html prototype/screens/products.html prototype/screens/product-detail.html prototype/shared/prototype-runtime.js prototype/tests/validate-click-chains.mjs prototype/tests/validate-business-runtime.mjs
git commit -m "feat: rebuild hearing store and product journeys"
```

### Task 6: Rebuild Points and Mall with a Consistent Redemption Transaction

**Files:**
- Create: `prototype/tests/validate-commerce-runtime.mjs`
- Modify: `prototype/screens/points.html`
- Modify: `prototype/screens/mall.html`
- Modify: `prototype/screens/mall-product.html`
- Modify: `prototype/screens/mall-confirm.html`
- Modify: `prototype/screens/mall-address.html`
- Modify: `prototype/shared/demo-store.js`
- Modify: `prototype/shared/figma-state.js`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: `getState()`, `redeemPoints('SKU-DRYBOX-001',1)`, address fixture `ADDR-DEMO-01`.
- Produces: `selectSku(sku)`, `setAddress(address)`, `getOrder(orderId)`, consistent `[data-sku]`, `[data-price]`, `[data-before]`, `[data-after]`, `[data-result]`.

- [ ] **Step 1: Write the failing commerce runtime test**

```js
await cdp.navigate('mall.html?reset=1', MOBILE_390);
check(await text('[data-demo-balance]') === '1,260', 'starting balance');
await cdp.clickAndWaitForFile('[data-sku="SKU-DRYBOX-001"]', 'mall-product.html');
check(await text('[data-price]') === '1,200', 'same detail price');
await cdp.clickAndWaitForFile('[data-redeem-entry]', 'mall-confirm.html');
check(await text('[data-price]') === '1,200', 'same confirm price');
await cdp.click('[data-confirm]');
check(await text('[data-after]') === '60', 'post-redemption balance');
```

Also assert one new `points.transactions` entry and one order with the same SKU/order ID.

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-commerce-runtime.mjs`

Expected: FAIL because selectors and cross-page state are incomplete.

- [ ] **Step 3: Implement the shared SKU and address contract**

```js
catalog: {
  'SKU-DRYBOX-001': { name:'助听器电子干燥盒', price:1200, image:'mall-drybox.png', stockStatus:'DEMO_AVAILABLE' }
},
addresses: {
  'ADDR-DEMO-01': { recipient:'王阿姨', phoneMasked:'138****8826', region:'上海市 徐汇区', detailMasked:'***路 **号' }
}
```

- [ ] **Step 4: Rebuild the five pages with Figma hierarchy**

`points.html` distinguishes available and pending points. `mall.html` reads balance and catalog. `mall-product.html` uses the 1,200-point drybox while following the Figma detail layout. `mall-confirm.html` displays item, quantity, address, before/after and explicit demo confirmation. `mall-address.html` provides a local masked address form and returns to confirmation.

```html
<article class="f-product" data-sku="SKU-DRYBOX-001">
  <img src="../assets/figma-section1/mall-drybox.png" alt="助听器电子干燥盒">
  <strong>助听器电子干燥盒</strong><span><b data-price>1,200</b> 积分</span>
</article>
```

- [ ] **Step 5: Add error and replay states**

Insufficient points shows a visible error and no order. Double-click confirmation disables the button while processing and creates exactly one order. Returning after success displays the updated 60 balance and matching points transaction.

- [ ] **Step 6: Run GREEN and prior business regression**

Run: `node prototype/tests/validate-commerce-runtime.mjs`

Expected: PASS same SKU/price, 1,260→60, one order, one transaction, idempotent confirm.

Run: `node prototype/tests/validate-business-runtime.mjs`

Expected: PASS the existing published commerce chain with updated selectors.

- [ ] **Step 7: Commit**

```bash
git add prototype/screens/points.html prototype/screens/mall.html prototype/screens/mall-product.html prototype/screens/mall-confirm.html prototype/screens/mall-address.html prototype/shared/demo-store.js prototype/shared/figma-state.js prototype/tests/validate-commerce-runtime.mjs prototype/tests/run-all.mjs
git commit -m "feat: align points mall and redemption state"
```

### Task 7: Complete the Referral R1–R4 Front/Back Demonstration

**Files:**
- Create: `prototype/tests/validate-referral-runtime.mjs`
- Modify: `prototype/screens/r1.html`
- Modify: `prototype/screens/r2.html`
- Modify: `prototype/screens/r3.html`
- Modify: `prototype/screens/r4.html`
- Modify: `prototype/shared/referral-demo.js`
- Modify: `prototype/shared/demo-store.js`
- Modify: `prototype/shared/analytics-demo.js`
- Modify: `prototype/tests/validate-click-chains.mjs`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: unified identity/referral state and `AmplifonAnalytics.track()`.
- Produces: `shareReferral(channel)`, `bindInvitee(phoneLast4)`, `advanceReferral(stage)`, `issueReward(points)`, four share channels and stable referral entity IDs.

- [ ] **Step 1: Write failing tests for all share paths and state transitions**

```js
const channels = ['WECHAT_FRIEND','MOMENTS_POSTER','SAVE_POSTER','COPY_CODE'];
for (const channel of channels) {
  await cdp.click(`[data-share-channel="${channel}"]`);
  check(await eventExists('share_click', channel), `${channel} tracked`);
}
check(await text('[data-poster-name]') === '王阿姨', 'display salutation on poster');
check(await storeValue('identity.crmCustomerName') !== '王阿姨', 'poster does not overwrite CRM name');
```

Then test invitee landing → verification → `AUTHORIZED`/`BOUND` → `TESTED` → `PURCHASED` → reward and points.

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-referral-runtime.mjs`

Expected: FAIL because only two share actions and a partial stage demo exist.

- [ ] **Step 3: Rebuild R1 and R2**

R1 follows the Figma reward hero, rule cards, invitation progress and primary poster CTA. R2 renders a complete poster using `referral-sound-art.svg`, local QR, display salutation, invite code and four share controls.

```html
<button data-share-channel="WECHAT_FRIEND">微信好友</button>
<button data-share-channel="MOMENTS_POSTER">朋友圈海报</button>
<button data-share-channel="SAVE_POSTER">保存海报</button>
<button data-share-channel="COPY_CODE">复制邀请码</button>
```

- [ ] **Step 4: Rebuild R3 invitee landing**

R3 is the invited friend page, not 王阿姨的奖励进度页. It shows inviter context, hearing/store-first value, phone-last-four verification and an explicit demo privacy note. Verification uses `identity.verify` and `referral.bind`; failure remains on the page with “联系门店”.

- [ ] **Step 5: Rebuild R4 invitation progress and points simulation**

R4 displays binding, hearing, purchase and reward states. A clearly labeled “推进演示阶段” control advances only local demo data. On `PURCHASED`, `issueReward(500)` may execute once, set `rewardStatus:'ISSUED'`, add a points transaction and show the same result in points and PC records.

- [ ] **Step 6: Add dialog focus and no-network safeguards**

Share sheet traps Tab/Shift+Tab, Escape closes, focus returns to the trigger. Each share action records intent and feedback but never uses Web Share API, clipboard, downloads, WeChat SDK or network requests.

- [ ] **Step 7: Run GREEN**

Run: `node prototype/tests/validate-referral-runtime.mjs`

Expected: PASS four share channels, poster identity, invitee bind, ordered stages, one reward and points sync.

Run: `node prototype/tests/validate-click-chains.mjs && node prototype/tests/validate-shell-runtime.mjs`

Expected: PASS R1→R2, invite link→R3→R4, modal focus and return.

- [ ] **Step 8: Commit**

```bash
git add prototype/screens/r1.html prototype/screens/r2.html prototype/screens/r3.html prototype/screens/r4.html prototype/shared/referral-demo.js prototype/shared/demo-store.js prototype/shared/analytics-demo.js prototype/tests/validate-referral-runtime.mjs prototype/tests/validate-click-chains.mjs prototype/tests/run-all.mjs
git commit -m "feat: complete the referral demonstration loop"
```

### Task 8: Rebuild HQ and Store PC Dashboards with Authorized Drilldown

**Files:**
- Create: `prototype/tests/validate-dashboard-drilldown.mjs`
- Modify: `prototype/screens/dashboard.html`
- Modify: `prototype/screens/dashboard_store.html`
- Modify: `prototype/shared/ops-runtime.js`
- Modify: `prototype/shared/ops-delivery.css`
- Modify: `prototype/tests/validate-business-runtime.mjs`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: referral entities, analytics events and reward state from `AmplifonDemoStore`.
- Produces: `setDashboardView('hq'|'store')`, `drillTo(nodeId)`, `getAllowedChildren(nodeId)`, `[data-org-level]`, `[data-org-node]`, `[data-evidence-referral-id]`.

- [ ] **Step 1: Write failing static and runtime dashboard contracts**

```js
const hierarchy = ['HQ','REGION_GROUP','REGION','CITY','STORE'];
check(await attr('[data-dashboard-root]','data-view') === 'hq', 'HQ view');
for (let i = 1; i < hierarchy.length; i += 1) {
  await cdp.click(`[data-org-level="${hierarchy[i]}"]`);
  check(await currentLevel() === hierarchy[i], `drilled to ${hierarchy[i]}`);
}
check(!(await exists('[data-org-level="CITY"]', 'dashboard_store.html')), 'store view hides HQ hierarchy');
```

Also attempt a direct HQ→CITY call and assert `DRILLDOWN_LEVEL_MISMATCH` with no state change.

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-dashboard-drilldown.mjs`

Expected: FAIL because current dashboards do not expose the new canonical hierarchy contract.

- [ ] **Step 3: Implement the shared hierarchy model**

```js
const ORG = {
  'CN': { level:'HQ', children:['EAST','SOUTH'] },
  'EAST': { level:'REGION_GROUP', children:['EAST-1'] },
  'EAST-1': { level:'REGION', children:['SHANGHAI'] },
  'SHANGHAI': { level:'CITY', children:['STORE-XH-001'] },
  'STORE-XH-001': { level:'STORE', children:[] },
};
```

`drillTo()` only accepts a direct child of the current node. Breadcrumb supports upward navigation. Every KPI, chart, ranking and evidence row reads the active scope.

- [ ] **Step 4: Rebuild the two 1440×900 layouts**

Match the Section overview: warm off-white canvas, red accent, left navigation, compact filters, clear KPI row, trend/funnel/region sections and evidence table. HQ includes view switch and hierarchy. Store includes only current store, referrals, follow-up, reward state and evidence.

- [ ] **Step 5: Connect the same referral records**

```html
<tr data-evidence-referral-id="REF-DEMO-001">
  <td data-inviter>王阿姨</td><td data-stage></td><td data-reward-status></td>
</tr>
```

Advancing R4 then reloading either dashboard must show the updated stage/reward. Values without a mock or interface owner display `待 IT 接口确认`, not invented numbers.

- [ ] **Step 6: Run GREEN and desktop regression**

Run: `node prototype/tests/validate-dashboard-drilldown.mjs`

Expected: PASS HQ/store views, five-level ordered drilldown, jump rejection, evidence sync.

Run: `node prototype/tests/validate-responsive.mjs`

Expected: PASS 10 PC pages at 1440×900 and no mobile shell leakage.

- [ ] **Step 7: Commit**

```bash
git add prototype/screens/dashboard.html prototype/screens/dashboard_store.html prototype/shared/ops-runtime.js prototype/shared/ops-delivery.css prototype/tests/validate-dashboard-drilldown.mjs prototype/tests/validate-business-runtime.mjs prototype/tests/run-all.mjs
git commit -m "feat: align HQ and store dashboards to Figma"
```

### Task 9: Complete Phase 1 Documentation and Field-Level Handoff

**Files:**
- Create: `prototype/docs/brd-phase1.md`
- Create: `prototype/docs/frontend-backend-contract.md`
- Create: `prototype/docs/field-mapping.md`
- Create: `prototype/docs/test-cases.md`
- Create: `prototype/docs/figma-traceability.md`
- Create: `prototype/tests/validate-delivery-docs.mjs`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: implemented screens, `contracts.js`, demo state, test selectors and source-map.
- Produces: auditable page→use case→field→endpoint→test→Figma evidence chain.

- [ ] **Step 1: Write a failing documentation validator**

```js
for (const file of ['brd-phase1.md','frontend-backend-contract.md','field-mapping.md','test-cases.md','figma-traceability.md']) {
  assert.ok(existsSync(join(docs,file)), `${file} exists`);
}
for (const field of ['wechat_nickname','crm_customer_name','display_salutation','binding_status','referral_inviter_id']) {
  assert.match(fieldMap, new RegExp(`\\| \\`${field}\\` \\|`));
}
assert.match(testCases, /接口联调后验收/);
for (const marker of ['TO' + 'DO', 'TB' + 'D', 'PLACE' + 'HOLDER']) {
  assert.ok(!allDocs.includes(marker), `undefined marker ${marker}`);
}
```

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-delivery-docs.mjs`

Expected: FAIL because the five delivery documents do not exist.

- [ ] **Step 3: Write the BRD**

For each persona and scenario, specify actor, trigger, precondition, happy path, exception, business rule, output, Phase 1 status and acceptance criteria. Cover guest 上善若水, bound member 王阿姨/李伯伯, invitee, store staff and HQ operations.

- [ ] **Step 4: Write the front/back contract**

Define request/response examples for identity verification, member summary, stores, products, points balance/transactions, catalog, redemption, referral bind/progress/reward, analytics and organization scope. Each endpoint records owner, auth, idempotency key, error codes, source system and “prototype mock / integration required” state.

```json
{
  "referral_id":"REF-DEMO-001",
  "inviter_member_id":"MEM-WANG-001",
  "invitee_lead_id":"LEAD-DEMO-001",
  "referral_stage":"AUTHORIZED",
  "reward_status":"NOT_ELIGIBLE"
}
```

- [ ] **Step 5: Write the field map**

Use columns: domain, UI label, canonical field, existing/new/derived, source system, current mapping candidate, required API, data type, enum, nullable, masking, owner, update trigger and acceptance evidence. Unknown ownership is written `Amplifon IT 确认 Owner`; it is not filled with a guessed system.

- [ ] **Step 6: Write test cases and traceability**

Each test case includes ID, persona, precondition, steps, expected UI, expected state/API, local automation status, integration status and evidence. Separate local prototype PASS from authentication, CRM, SCRM, WeChat, points ledger and store data items that require interface integration.

- [ ] **Step 7: Run GREEN and commit**

Run: `node prototype/tests/validate-delivery-docs.mjs`

Expected: PASS five documents, core fields, interface statuses and no placeholders.

```bash
git add prototype/docs/brd-phase1.md prototype/docs/frontend-backend-contract.md prototype/docs/field-mapping.md prototype/docs/test-cases.md prototype/docs/figma-traceability.md prototype/tests/validate-delivery-docs.mjs prototype/tests/run-all.mjs
git commit -m "docs: add Phase 1 implementation handoff"
```

### Task 10: Run Full Responsive and Visual Acceptance

**Files:**
- Create: `prototype/tests/validate-figma-responsive.mjs`
- Modify: `prototype/tests/validate-responsive.mjs`
- Modify: `prototype/tests/run-all.mjs`
- Refresh: `prototype/artifacts/screenshots/*.png`

**Interfaces:**
- Consumes: all 19 mobile pages, 10 PC pages, stable selectors and Chrome harness.
- Produces: deterministic computed-style evidence and screenshot set for 375/390/430, 125%, desktop-stage and PC dashboards.

- [ ] **Step 1: Add exact viewport and visual geometry assertions**

```js
const MOBILE_375 = { width:375, height:812, deviceScaleFactor:1, mobile:true };
const MOBILE_390 = { width:390, height:844, deviceScaleFactor:1, mobile:true };
const MOBILE_430 = { width:430, height:932, deviceScaleFactor:1, mobile:true };
check(document.documentElement.scrollWidth === innerWidth, 'no horizontal overflow');
check(minTouchTarget >= 44, 'touch target floor');
check(coreFontFloor >= 14 && compactFontFloor >= 12, 'type floors');
check(fixedOverlapCount === 0, 'fixed elements do not overlap actions/content');
```

Assert header and footer stay in the viewport while `app-scroll.scrollTop` changes. Assert the 400 button is visible but overlaps zero visible text/actions.

- [ ] **Step 2: Run RED before visual fixes**

Run: `node prototype/tests/validate-figma-responsive.mjs`

Expected: FAIL on newly introduced 375 or page-specific Figma geometry until CSS is calibrated.

- [ ] **Step 3: Apply only evidence-driven responsive fixes**

Use shared CSS for wrapping, grid collapse, image containment and safe-area offsets. Do not add page-specific negative margins unless a screenshot and computed geometry identify the exact collision.

```css
@media (max-width:359px){.f-grid-2{grid-template-columns:1fr}}
.f-card>*{min-width:0}
.f-copy{overflow-wrap:anywhere}
img{max-width:100%;height:auto}
```

- [ ] **Step 4: Capture the acceptance set**

Capture default and 125% at 390×844 for all 19 mobile pages, plus 375 and 430 defaults for the five primary pages, stores, mall-confirm, R2, R3 and R4. Capture both dashboards at 1440×900 default and 125%. Use deterministic filenames such as `figma-home-390x844-default.png`.

- [ ] **Step 5: Manually inspect every capture**

Record per image: header, back, content start, text clipping, imagery, primary CTA, 400 button, bottom navigation, safe area, modal state and business-copy correctness. Any failure returns to Step 3 and regenerates the affected image.

- [ ] **Step 6: Run all browser and static gates**

Run: `node prototype/tests/run-all.mjs`

Expected: exit 0 and transcript refreshed; no validator may be skipped because Chrome failed.

Run: `git diff --check`

Expected: exit 0.

- [ ] **Step 7: Commit**

```bash
git add prototype/shared prototype/screens prototype/tests prototype/artifacts/screenshots prototype/artifacts/validation-output.txt
git commit -m "test: verify Figma mobile and dashboard experience"
```

### Task 11: Update the Delivery Report and Local Preview

**Files:**
- Modify: `prototype/index.html`
- Modify: `prototype/README.md`
- Modify: `prototype/artifacts/verification-report.md`
- Modify: `prototype/docs/implementation-plan.md`

**Interfaces:**
- Consumes: final test transcript, screenshots, commit IDs and test counts.
- Produces: client-readable local entry, current verification status and precise preview commands.

- [ ] **Step 1: Add failing publication-document assertions**

Extend `validate-publication-safety.mjs`:

```js
assert.match(readme, /Figma Section 1/);
assert.match(readme, /上善若水/);
assert.match(readme, /首页不展示预约信息/);
assert.match(report, /Gate G/);
assert.match(report, /接口联调后验收/);
```

- [ ] **Step 2: Run RED**

Run: `node prototype/tests/validate-publication-safety.mjs`

Expected: FAIL because current README/report describe the 0820 baseline.

- [ ] **Step 3: Update local entry and documentation**

Index mobile entry remains before PC. Add deterministic demo links:

```html
<a href="screens/home.html?identity=guest">首次进入 · 上善若水</a>
<a href="screens/home.html?identity=member">已绑定会员 · 王阿姨</a>
<a href="screens/home.html?identity=invitee">受邀新客</a>
```

README documents the normal mobile entry, three fixtures, the PC HQ/store entries, local server command and Phase 1 limitations. Verification report lists every gate, command, exit code, screenshot count, local PASS and integration-required items.

- [ ] **Step 4: Start and verify local preview**

Run: `python3 -m http.server 8020 --directory prototype`

Expected URLs:

```text
http://127.0.0.1:8020/
http://127.0.0.1:8020/screens/home.html
http://127.0.0.1:8020/screens/home.html?identity=guest
http://127.0.0.1:8020/screens/dashboard.html
```

Check each returns HTTP 200 and complete the home→stores, mall and referral smoke paths in a browser.

- [ ] **Step 5: Run GREEN and commit**

Run: `node prototype/tests/validate-publication-safety.mjs && node prototype/tests/run-all.mjs`

Expected: exit 0; report and transcript match the same local commit contents.

```bash
git add prototype/index.html prototype/README.md prototype/artifacts/verification-report.md prototype/artifacts/validation-output.txt prototype/docs/implementation-plan.md
git commit -m "docs: prepare Figma Section 1 prototype delivery"
```

### Task 12: Publish GitHub Pages and Complete True-Device Gate

**Files:**
- Modify after evidence: `prototype/artifacts/verification-report.md`
- Modify after evidence: `prototype/README.md`

**Interfaces:**
- Consumes: clean tested branch and GitHub remote `liumengyuanthu-source/amplifon`.
- Produces: public root/mobile/PC URLs, remote commit evidence, HTTP checks and iOS/Android smoke record.

- [ ] **Step 1: Verify exact publication scope before push**

Run: `git status --short --branch`

Expected: clean worktree and branch only ahead by reviewed commits.

Run: `node prototype/tests/run-all.mjs`

Expected: exit 0 immediately before publication.

Run: `git diff origin/main...HEAD --name-only`

Expected: only prototype implementation, documentation, tests, assets and evidence; no XLSX, PPTX, MOV, ZIP, Figma token or local absolute-path artifact.

- [ ] **Step 2: Push the reviewed commits**

```bash
git push origin main
```

Expected: remote `main` advances to the reviewed local HEAD.

- [ ] **Step 3: Poll GitHub Pages without an unbounded wait**

Check up to ten times with a short bounded interval; stop immediately when the remote HTML contains the new Figma version marker. Validate HTTP 200 for:

```text
https://liumengyuanthu-source.github.io/amplifon/
https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html
https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html?identity=guest
https://liumengyuanthu-source.github.io/amplifon/prototype/screens/r2.html
https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard.html
https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard_store.html
```

- [ ] **Step 4: Perform online browser smoke tests**

Validate guest/member/invitee states, fixed Header/Footer, page return, scroll, member code close, 400 dialog, stores, hearing test, products, mall 1,260→60, four referral share actions, invitee verification, R4 reward, HQ drilldown and store permission.

- [ ] **Step 5: Perform true-device checks**

On one iOS and one Android device, run: home open, vertical scroll, all five tabs, back on a second-level page, QR dialog close, 400 dialog close, stores→detail, mall confirmation, R1→R2 and R3 verification. Record browser/OS, timestamp, URL, result and screenshot reference.

- [ ] **Step 6: Update Gate G evidence and rerun safety**

Only after online and device checks pass, change Gate G to PASS in README/report. If a physical platform is unavailable, leave that row `待真机验收`; do not mark the whole Gate PASS.

Run: `node prototype/tests/validate-publication-safety.mjs && git diff --check`

Expected: exit 0.

- [ ] **Step 7: Commit and push evidence**

```bash
git add prototype/README.md prototype/artifacts/verification-report.md
git commit -m "docs: record Figma prototype online acceptance"
git push origin main
```

Expected: public documentation identifies the exact commit and does not imply production integration is complete.

---

## Final Acceptance Checklist

- [ ] 19 mobile and 10 PC pages remain present; broken links and external URLs are zero.
- [ ] 15 active mobile frames use full Figma node context; 4 mobile + 2 PC frames use the approved overview fallback and are identified for later pixel calibration.
- [ ] 首页-2 and all appointment data are absent from the public prototype.
- [ ] Guest 上善若水, bound member 王阿姨/李伯伯 and invitee states are independently demonstrable.
- [ ] WeChat nickname, CRM name, display salutation, binding status and inviter ID remain separate fields.
- [ ] Fixed Header/Footer, visible back, 400 entry, native mobile scroll and desktop middle-content drag all pass.
- [ ] Hearing, stores, products, mall and referral chains complete without introducing out-of-scope functions.
- [ ] Mall uses one 1,200-point SKU and produces the verified 1,260→60 transaction.
- [ ] R1–R4 provide four share methods, invitee verification, progress, reward and PC evidence using one referral record.
- [ ] HQ and store dashboards remain desktop, have correct permissions and support direct-child drilldown only.
- [ ] BRD, front/back contract, field map, test cases, traceability and verification report match the implemented selectors and state fields.
- [ ] 375/390/430, 125%, 390×844 desktop stage and 1440×900 PC checks pass with no clipping or fixed-control overlap.
- [ ] GitHub Pages and available physical devices complete Gate G without overstating production integration.

## Plan Self-Review

- Spec coverage: Sections 1–17 map to Tasks 1–12 and the final checklist; no page, identity state, business boundary, PC permission, documentation deliverable or publication Gate is unassigned.
- 待办项扫描：计划不存在未定义的实现占位。未知生产 Owner 只使用明确的客户侧状态 `Amplifon IT 确认 Owner`。
- Interface consistency: all tasks use `AmplifonDemoStore`, `AmplifonAnalytics`, `AmplifonMockApi.request`, the five canonical identity fields, `SKU-DRYBOX-001`, `REF-DEMO-001` and the same referral stage enum.
- Test ordering: every implementation task starts with a failing focused assertion, ends with its affected regressions, and commits a self-contained deliverable.
- Scope control: only two PC dashboards are visually rebuilt; the other eight PC pages are regression-protected. No real external action, appointment, family coordination or periodic push is introduced.
