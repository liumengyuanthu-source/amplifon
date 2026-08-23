# Amplifon Referral Legacy UI and Appointment Entry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** Rebuild the mobile referral demo around the three approved legacy UI references, route the invitee from binding through store selection to a non-submitting appointment entry page, keep Wang Auntie's progress at BOUND / 待测听, and update the delivery and recording package without fabricating downstream business facts.

**Architecture:** AmplifonDemoStore remains the only state and analytics source of truth. referral-demo.js owns R1–R4 share, bind, and render behavior; prototype-runtime.js owns referral-aware store selection and the appointment-entry boundary. The appointment page consumes URL/store context, emits only appointment_page_view, and never creates an appointment entity.

**Tech Stack:** Static HTML/CSS, browser-native JavaScript, localStorage-backed AmplifonDemoStore, Node.js validators, Chrome DevTools Protocol test harness, GitHub Pages, Swift/AVFoundation recording renderer.

**Spec:** docs/superpowers/specs/2026-08-23-amplifon-referral-legacy-ui-and-appointment-entry-design.md

## Global Constraints

- R2, R3, and R4 use the three approved legacy screenshots as their only visual reference.
- The referral journey is R1 → R2 → R3 → stores → appointment entry; it never enters hearing-test.html.
- The appointment journey stops after the page renders; it does not submit, confirm, persist, or synchronize an appointment.
- Referral state stops at BOUND. Store and appointment page views never create ARRIVED, TESTED, or PURCHASED facts.
- Wang Auntie's R4 view shows 李伯伯 / 上善若水 as 已绑定 / 待测听.
- The independent hearing test remains available from Service.
- Mobile acceptance is 390 × 844 and 430 × 932, plus 125% text scale; core text is at least 14px, compact labels at least 12px, controls at least 44 × 44.
- The appointment page has a fixed header and 400 support control but no five-tab footer.
- Runtime uses no network, clipboard, download, native WeChat, tel:, or appointment API.
- Existing uncommitted QR-integrity work in demo-qr.svg, code.html, r2.html, validate-qr-integrity.mjs, run-all.mjs, and generated screenshots/transcript is preserved, never reset or silently overwritten.
- Only named acceptance screenshots for this change are staged; unrelated regenerated artifacts are restored to their pre-task state.
- Mobile and PC videos remain separate deliverables.

---

## File Map

| File | Responsibility |
|---|---|
| prototype/screens/r2.html | Approved legacy invitation-poster UI and visible share controls |
| prototype/screens/r3.html | Approved legacy invitee landing, verification, bound state, and store CTA |
| prototype/screens/r4.html | Approved legacy progress UI and member-only data |
| prototype/screens/stores.html | Existing list plus referral-context navigation |
| prototype/screens/appointment.html | New non-submitting appointment-entry page |
| prototype/shared/demo-store.js | Canonical identity, referral, store, points, and analytics state |
| prototype/shared/referral-demo.js | R1–R4 share/bind/render behavior |
| prototype/shared/prototype-runtime.js | Store routing and appointment boundary behavior |
| prototype/shared/page-manifest.js | Page inventory, title, source, and back target |
| prototype/tests/validate-referral-appointment-runtime.mjs | Full mobile referral/store/appointment browser contract |
| prototype/tests/validate-referral-legacy-fidelity.mjs | Legacy visual and responsive evidence |
| prototype/docs/*.md | BRD, field dictionary, interface contract, tests, traceability, voiceover |
| demo/tools/capture_v3_keyframes.mjs | Deterministic mobile/PC recording path |
| demo/recordings/v4 | Separate mobile and PC masters and QA evidence |

---

### Task 1: Create the failing end-to-end boundary contract

**Files:**
- Create: prototype/tests/validate-referral-appointment-runtime.mjs
- Create: docs/superpowers/reports/2026-08-23-amplifon-referral-legacy-ui-appointment-entry.md
- Modify after GREEN: prototype/tests/run-all.mjs

**Interfaces:**
- Consumes: launchBrowser(root), MOBILE_390, and CDP helpers from browser-harness.mjs.
- Produces: one browser-backed contract for R1 → R2 → R3 → stores → appointment and exact state/event/privacy assertions.

- [ ] **Step 1: Snapshot pre-existing dirty paths**

    git status --short
    git diff -- prototype/screens/r2.html prototype/assets/demo-qr.svg prototype/tests/run-all.mjs

Expected: QR work remains visible. Do not use reset, checkout, clean, or a broad restore.

- [ ] **Step 2: Write the failing journey test**

The test performs actual clicks:

    await cdp.navigate('r1.html?identity=member', MOBILE_390);
    await cdp.click('[data-nav="r2.html"]');
    await cdp.click('[data-share-channel="WECHAT_FRIEND"]');
    await cdp.click('[data-invitee-demo-link]');
    await cdp.evaluate("document.querySelector('[data-referral-phone]').value='8826'");
    await cdp.click('[data-referral-verify]');
    await cdp.waitFor("AmplifonDemoStore.getState().referral.currentStage==='BOUND'", 'invitee bound');
    await cdp.click('[data-referral-store-entry]');
    await cdp.click('[data-store-id="STORE-XUHUI-001"] [data-store-action="select"]');
    await cdp.waitFor("location.pathname.endsWith('/appointment.html')", 'appointment entry');

The final state assertions are:

    assert.equal(state.referral.currentStage, 'BOUND');
    assert.equal(state.referral.inviteeLeadId, 'LEAD-DEMO-001');
    assert.equal(state.referral.storeId, 'STORE-XUHUI-001');
    assert.equal(Object.hasOwn(state, 'appointment'), false);
    assert.equal(events.filter(e => e.eventName === 'appointment_page_view').length, 1);
    assert.equal(events.some(e => /^appointment_(submit|confirmed|synced)$/.test(e.eventName)), false);

Also test direct guest/invitee R4 privacy, normal store selection isolation, appointment confirm feedback without state change, and all visible R4 controls without stage advancement.

- [ ] **Step 3: Run RED**

    node prototype/tests/validate-referral-appointment-runtime.mjs

Expected: failure on missing appointment.html, missing store CTA, and current R4 behavior.

- [ ] **Step 4: Record raw RED output in the report**

Include command, exit code, and exact failure messages. Keep this test unregistered until it is GREEN.

- [ ] **Step 5: Commit the unregistered test and report**

    git add prototype/tests/validate-referral-appointment-runtime.mjs docs/superpowers/reports/2026-08-23-amplifon-referral-legacy-ui-appointment-entry.md
    git diff --cached --name-status
    git commit -m "test: define referral appointment boundary"

---

### Task 2: Restore R2 to the approved legacy invitation poster

**Files:**
- Modify: prototype/screens/r2.html
- Modify: prototype/shared/referral-demo.js
- Modify: prototype/tests/validate-referral-runtime.mjs
- Preserve: prototype/assets/demo-qr.svg
- Test: prototype/tests/validate-qr-integrity.mjs

**Interfaces:**
- Consumes: AmplifonDemoStore.recordShare(channel) and advanceReferral('SHARED').
- Produces: data-referral-poster, data-poster-name, data-invite-code, three visible data-share-channel controls, data-share-feedback, and data-invitee-demo-link.

- [ ] **Step 1: Add failing legacy R2 assertions**

    assert.match(r2Html, /data-share-channel="WECHAT_FRIEND"[^>]*>[^<]*发给微信好友/);
    assert.match(r2Html, /data-share-channel="MOMENTS_POSTER"[^>]*>[^<]*生成朋友圈海报/);
    assert.match(r2Html, /data-share-channel="SAVE_POSTER"[^>]*>[^<]*保存到相册/);
    assert.match(r2Html, /含报告解读[^<]*约 30 分钟/);
    assert.doesNotMatch(r2Html, /无需设备|专属邀请|发送演示海报/);

- [ ] **Step 2: Verify RED while QR remains GREEN**

    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-qr-integrity.mjs

- [ ] **Step 3: Replace R2 composition**

Use this semantic structure and the approved screenshot's spacing/colors:

    <section class="legacy-poster" data-referral-poster>
      <div class="legacy-poster__inviter"><span data-poster-name>王阿姨</span> 邀请您</div>
      <h1>免费做一次<br><em>专业听力检查</em></h1>
      <p>含报告解读 · 约 30 分钟<br>检查后购机再享 <strong>10,000 积分</strong></p>
      <div class="legacy-poster__qr">
        <img data-demo-qr src="../assets/demo-qr.svg" alt="完整安湃声演示邀请二维码，不用于真实核销">
        <div class="asset-fallback" hidden>演示二维码加载失败</div>
      </div>
      <p>长按识别小程序码 · 邀请码 <b data-invite-code>AMP 8826</b></p>
    </section>
    <button data-share-channel="WECHAT_FRIEND">发给微信好友</button>
    <button data-share-channel="MOMENTS_POSTER">生成朋友圈海报</button>
    <button data-share-channel="SAVE_POSTER">保存到相册</button>
    <p data-share-feedback aria-live="polite"></p>
    <a href="r3.html?invitee=1" data-invitee-demo-link hidden>模拟好友打开邀请</a>

Preserve the current full QR SVG, metadata, quiet zone, fallback, and decoder contract.

- [ ] **Step 4: Make visible share actions direct and local-only**

shareReferral(channel) records the channel, emits share_click, shows feedback, and reveals data-invitee-demo-link. The old four-option bottom sheet is not the guided UI. R1 “复制邀请码” emits COPY_CODE so the analytics contract retains four channels.

- [ ] **Step 5: Run focused GREEN**

    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-qr-integrity.mjs
    node prototype/tests/validate-click-chains.mjs

- [ ] **Step 6: Commit without staging unrelated screenshot changes**

    git add prototype/screens/r2.html prototype/shared/referral-demo.js prototype/tests/validate-referral-runtime.mjs
    git diff --cached --name-status
    git commit -m "feat: restore the legacy referral poster"

---

### Task 3: Restore R3 and route the bound invitee to stores

**Files:**
- Modify: prototype/screens/r3.html
- Modify: prototype/shared/referral-demo.js
- Modify: prototype/tests/validate-referral-runtime.mjs
- Modify: prototype/tests/validate-click-chains.mjs

**Interfaces:**
- Consumes: AmplifonReferralDemo.bindInvitee('8826') and LEAD-DEMO-001.
- Produces: data-referral-verify, data-referral-bound-state, and data-referral-store-entry.

- [ ] **Step 1: Change tests to require R3 → stores and forbid R3 → hearing**

    assert.equal(graph['r3.html'].has('hearing-test.html'), false);
    assert.equal(graph['r3.html'].has('stores.html'), true);
    assert.match(r3Html, /邀请已接受，下一步选择服务门店/);

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-click-chains.mjs

- [ ] **Step 3: Rebuild the legacy R3 hierarchy**

Retain the shared fixed shell. Use the approved inviter pill, free professional hearing-check hero, two benefit rows, green authorization CTA, 90-day protection/privacy copy, and secondary “先逛逛，稍后再接受”.

The bound state is:

    <section data-referral-bound-state hidden>
      <p>邀请已接受，下一步选择服务门店</p>
      <a data-referral-store-entry href="stores.html?flow=referral&amp;invitee=LEAD-DEMO-001">选择门店</a>
    </section>

- [ ] **Step 4: Update renderInvitee and bindInvitee**

After successful verification:
- identity stays INVITEE;
- referral reaches BOUND once;
- verification controls hide;
- data-referral-bound-state shows;
- feedback never mentions online hearing test;
- referral_phone_verified and referral_bound each occur once.

- [ ] **Step 5: Run GREEN**

    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-click-chains.mjs
    node prototype/tests/validate-identity-states.mjs

- [ ] **Step 6: Commit**

    git add prototype/screens/r3.html prototype/shared/referral-demo.js prototype/tests/validate-referral-runtime.mjs prototype/tests/validate-click-chains.mjs
    git diff --cached --check
    git commit -m "feat: route bound invitees to store selection"

---

### Task 4: Add referral-aware store navigation and appointment entry

**Files:**
- Create: prototype/screens/appointment.html
- Modify: prototype/screens/stores.html
- Modify: prototype/shared/prototype-runtime.js
- Modify: prototype/shared/page-manifest.js
- Modify: prototype/index.html
- Modify: prototype/tests/validate-referral-appointment-runtime.mjs
- Modify: prototype/tests/validate-business-runtime.mjs

**Interfaces:**
- Consumes: flow=referral, invitee=LEAD-DEMO-001, and selected storeId.
- Produces: appointment.html?flow=referral&store=STORE-XUHUI-001&invitee=LEAD-DEMO-001, data-appointment-entry, data-appointment-confirm, data-appointment-boundary, and one appointment_page_view.

- [ ] **Step 1: Add route-isolation assertions**

Normal stores.html selection stays on the list. Referral-context selection reaches appointment.html. Both write the canonical selected store; neither advances referral stage.

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-referral-appointment-runtime.mjs
    node prototype/tests/validate-business-runtime.mjs

- [ ] **Step 3: Parse referral context once**

    function referralFlowContext() {
      var params = new URLSearchParams(location.search);
      return {
        active: params.get('flow') === 'referral',
        inviteeLeadId: params.get('invitee') || null
      };
    }

When active, set data-referral-flow=true, title “选择服务门店”, emit store_list_view with source=referral, and navigate after select. Normal store actions retain existing behavior.

- [ ] **Step 4: Build appointment.html**

The page uses the shared shell, a local photographic asset, store name/distance/address/phone, readonly 李伯伯 and masked phone, date/time/staff rows, visible confirm CTA, 400 support, and no tabbar.

    <section data-appointment-entry data-store-id="STORE-XUHUI-001">
      <img src="../assets/figma-section1/home-service-hero.png" alt="安湃声门店服务场景">
      <h1>门店预约</h1>
      <h2 data-appointment-store-name>徐汇门店</h2>
      <p data-appointment-store-address>上海市徐汇区演示路 1 号</p>
      <label>姓名<input value="李伯伯" readonly></label>
      <label>手机号<input value="152****6755" readonly></label>
      <button data-appointment-field="date">请选择日期</button>
      <button data-appointment-field="time">请选择时间</button>
      <button data-appointment-field="staff">请选择服务店员</button>
      <button data-appointment-confirm>确认预约</button>
      <p data-appointment-boundary aria-live="polite">本次原型演示到预约页面；后续沿用现有门店预约流程。</p>
    </section>

- [ ] **Step 5: Implement the no-write appointment setup**

On page load, emit appointment_page_view once with source=referral and storeId. Clicking confirm only changes data-appointment-boundary to “后续沿用现有门店预约流程，本次原型不提交预约”. It emits no event and writes no state.

- [ ] **Step 6: Run GREEN and outbound checks**

    node prototype/tests/validate-referral-appointment-runtime.mjs
    node prototype/tests/validate-business-runtime.mjs
    node prototype/tests/validate-outbound-scanner.mjs

- [ ] **Step 7: Commit**

    git add prototype/screens/appointment.html prototype/screens/stores.html prototype/shared/prototype-runtime.js prototype/shared/page-manifest.js prototype/index.html prototype/tests/validate-referral-appointment-runtime.mjs prototype/tests/validate-business-runtime.mjs
    git diff --cached --check
    git commit -m "feat: add the referral appointment entry"

---

### Task 5: Restore R4 and remove member-side stage advancement

**Files:**
- Modify: prototype/screens/r4.html
- Modify: prototype/shared/referral-demo.js
- Modify: prototype/tests/validate-referral-runtime.mjs
- Modify: prototype/tests/validate-referral-appointment-runtime.mjs
- Modify: prototype/tests/validate-final-cross-task.mjs

**Interfaces:**
- Consumes: referral.currentStage, inviteeDisplaySalutation, inviteeWechatNickname, referralId, and storeId.
- Produces: legacy four-counter summary, one canonical data-referral-record, visual stages 绑定 / 测听 / 购机, and no data-referral-advance.

- [ ] **Step 1: Add failing BOUND/no-advance assertions**

    assert.doesNotMatch(r4Html + referralRuntime, /data-referral-advance|推进演示阶段|advanceProgress/);
    assert.match(bodyText, /李伯伯.*已绑定/);
    assert.match(bodyText, /上善若水/);
    assert.match(bodyText, /待测听/);
    assert.doesNotMatch(bodyText, /已到店|已购机|奖励已发放/);

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-final-cross-task.mjs

- [ ] **Step 3: Rebuild legacy R4**

Use the approved dark summary card and three-stage record cards. The canonical first card is generated from REF-DEMO-001 and reads 李伯伯 · 已绑定, 微信昵称：上善若水, 待测听. If two background cards are retained for visual fidelity, mark them data-referral-background-record and exclude them from analytics, Dashboard, counts, and canonical selectors.

- [ ] **Step 4: Delete the user-facing progression interface**

Remove NEXT_STAGE, advanceProgress, data-referral-advance handler, and AmplifonReferralDemo.advanceReferral. Keep AmplifonDemoStore.advanceReferral only for deterministic non-UI fixtures.

- [ ] **Step 5: Run GREEN**

    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-referral-appointment-runtime.mjs
    node prototype/tests/validate-final-cross-task.mjs
    node prototype/tests/validate-identity-states.mjs

- [ ] **Step 6: Commit**

    git add prototype/screens/r4.html prototype/shared/referral-demo.js prototype/tests/validate-referral-runtime.mjs prototype/tests/validate-referral-appointment-runtime.mjs prototype/tests/validate-final-cross-task.mjs
    git diff --cached --check
    git commit -m "fix: stop member referral progress at binding"

---

### Task 6: Align HQ and Store Dashboards to the BOUND record

**Files:**
- Modify: prototype/shared/ops-runtime.js
- Modify: prototype/tests/validate-dashboard-drilldown.mjs
- Modify: prototype/tests/validate-business-runtime.mjs
- Modify: prototype/artifacts/screenshots/figma-dashboard-hq-1440x900-default.png
- Modify: prototype/artifacts/screenshots/figma-dashboard-store-1440x900-default.png

**Interfaces:**
- Consumes: the same AmplifonDemoStore referral object used by R4.
- Produces: HQ/Store evidence showing REF-DEMO-001 at BOUND, with no appointment, purchase, or issued reward.

- [ ] **Step 1: Add BOUND-only assertions**

    assert.deepEqual(model.records.map(r => [r.referralId, r.currentStage]), [['REF-DEMO-001', 'BOUND']]);
    assert.equal(model.rewardPoints, 0);
    assert.equal(model.rewardStatus, 'NOT_ELIGIBLE');
    assert.doesNotMatch(renderedText, /预约已提交|已到店|PURCHASED|ISSUED|\+500/);

- [ ] **Step 2: Run Dashboard tests and capture any RED caused by stale purchased fixtures**

    node prototype/tests/validate-dashboard-drilldown.mjs
    node prototype/tests/validate-business-runtime.mjs

- [ ] **Step 3: Seed guided Dashboard state only through BOUND**

Remove guided-route calls to issueReferralReward or stages beyond BOUND. Do not change HQ five-level descendants filtering or Store authorization lock.

- [ ] **Step 4: Run GREEN and inspect 1440 × 900 HQ/Store screenshots**

    node prototype/tests/validate-dashboard-drilldown.mjs
    node prototype/tests/validate-business-runtime.mjs

- [ ] **Step 5: Commit code, tests, and only the two named PC screenshots**

    git add prototype/shared/ops-runtime.js prototype/tests/validate-dashboard-drilldown.mjs prototype/tests/validate-business-runtime.mjs prototype/artifacts/screenshots/figma-dashboard-hq-1440x900-default.png prototype/artifacts/screenshots/figma-dashboard-store-1440x900-default.png
    git commit -m "fix: align dashboard evidence to bound referral"

---

### Task 7: Update inventory, shell, provenance, and public links

**Files:**
- Modify: prototype/shared/page-manifest.js
- Modify: prototype/tests/validate-inventory.mjs
- Modify: prototype/tests/validate-mobile-contract.mjs
- Modify: prototype/tests/validate-click-chains.mjs
- Modify: prototype/tests/validate-figma-source.mjs
- Modify: prototype/assets/figma-section1/source-map.json
- Modify: prototype/index.html
- Modify: prototype/README.md
- Modify: README.md

**Interfaces:**
- Consumes: appointment.html metadata.
- Produces: 20 mobile pages, 10 PC pages, 30 cards, valid local links, and user-reference provenance.

- [ ] **Step 1: Change counts and back-target expectations first**

    const MOBILE = ['home','service','code','benefits','me','points','hearing-test','stores','appointment','store-detail','mall','mall-product','mall-confirm','mall-address','products','product-detail','r1','r2','r3','r4'];
    assert.equal(MOBILE.length, 20);
    assert.equal(cards.length, 30);

Appointment back target is stores.html?flow=referral&invitee=LEAD-DEMO-001.

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-inventory.mjs
    node prototype/tests/validate-mobile-contract.mjs
    node prototype/tests/validate-figma-source.mjs

- [ ] **Step 3: Add manifest metadata**

    { file: 'appointment.html', kind: 'mobile', title: '门店预约', backTarget: 'stores.html?flow=referral&invitee=LEAD-DEMO-001', screenId: 'MP-APPOINTMENT-ENTRY-01', figmaNode: 'user-reference:store-appointment-entry-target', sourceLevel: 'user-reference' }

Keep the excluded Figma 首页-2 node excluded. Add the user-provided screenshot path and SHA-256 separately to source-map.json; never relabel it as a Figma node.

- [ ] **Step 4: Update index and README routes**

The public mobile mainline starts at r1.html?identity=member. Invitee flow ends at appointment entry. Member continuation is R4 → Service → Benefits → Points → Mall.

- [ ] **Step 5: Run GREEN**

    node prototype/tests/validate-inventory.mjs
    node prototype/tests/validate-mobile-contract.mjs
    node prototype/tests/validate-click-chains.mjs
    node prototype/tests/validate-figma-source.mjs
    node prototype/tests/validate-publication-safety.mjs
    node prototype/tests/validate-outbound-scanner.mjs

- [ ] **Step 6: Commit**

    git add prototype/shared/page-manifest.js prototype/tests/validate-inventory.mjs prototype/tests/validate-mobile-contract.mjs prototype/tests/validate-click-chains.mjs prototype/tests/validate-figma-source.mjs prototype/assets/figma-section1/source-map.json prototype/index.html prototype/README.md README.md
    git commit -m "docs: expose the referral appointment journey"

---

### Task 8: Add legacy visual and responsive gates

**Files:**
- Create: prototype/tests/validate-referral-legacy-fidelity.mjs
- Modify: prototype/tests/validate-responsive.mjs
- Modify: prototype/tests/validate-figma-responsive.mjs
- Modify: prototype/tests/run-all.mjs
- Create/Modify: named PNGs under prototype/artifacts/screenshots

**Interfaces:**
- Consumes: stable selectors from Tasks 2–5.
- Produces: geometry checks and named acceptance images for R2/R3/R4/appointment.

- [ ] **Step 1: Write the failing visual validator**

Scenarios:

    ['r2.html?identity=member', 'r2', ['[data-referral-poster]','[data-share-channel="WECHAT_FRIEND"]']]
    ['r3.html?invitee=1', 'r3', ['[data-invitee-landing]','[data-referral-verify]']]
    ['r4.html?identity=member', 'r4', ['[data-referral-progress]','[data-referral-record]']]
    ['appointment.html?flow=referral&store=STORE-XUHUI-001&invitee=LEAD-DEMO-001', 'appointment', ['[data-appointment-entry]','[data-appointment-confirm]']]

At origin and after scrolling assert scrollWidth equals viewport width, fixed shell geometry, no visible overlap, 14/12px text floors, 44px controls, and no appointment tabbar.

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-referral-legacy-fidelity.mjs

- [ ] **Step 3: Add appointment and new R4 selectors to both existing responsive matrices**

Replace stale R4 data-referral-advance focus targets with data-referral-record.

- [ ] **Step 4: Run GREEN and generate evidence**

    node prototype/tests/validate-responsive.mjs
    node prototype/tests/validate-figma-responsive.mjs
    node prototype/tests/validate-referral-legacy-fidelity.mjs

Required images:
- referral-legacy-r2-390x844.png
- referral-legacy-r2-390x844-font125.png
- referral-legacy-r2-430x932.png
- referral-legacy-r3-390x844.png
- referral-legacy-r3-bound-390x844.png
- referral-legacy-r4-bound-390x844.png
- referral-appointment-entry-390x844.png
- referral-appointment-entry-430x932.png

- [ ] **Step 5: Inspect every named image against the four spec references**

Record hierarchy, spacing, color, typography, QR integrity, labels, scroll reachability, and fixed-control results. Fix visible mismatches before proceeding.

- [ ] **Step 6: Register both new validators only after GREEN**

Add validate-referral-appointment-runtime.mjs and validate-referral-legacy-fidelity.mjs to run-all.mjs after referral validation and before Dashboard/business validation.

- [ ] **Step 7: Commit tests and named evidence**

    git add prototype/tests/validate-referral-legacy-fidelity.mjs prototype/tests/validate-responsive.mjs prototype/tests/validate-figma-responsive.mjs prototype/tests/run-all.mjs prototype/artifacts/screenshots/referral-legacy-*.png prototype/artifacts/screenshots/referral-appointment-entry-*.png
    git commit -m "test: verify legacy referral and appointment visuals"

---

### Task 9: Update BRD, field-level handoff, test cases, and traceability

**Files:**
- Modify: prototype/docs/brd-phase1.md
- Modify: prototype/docs/field-mapping.md
- Modify: prototype/docs/frontend-backend-contract.md
- Modify: prototype/docs/test-cases.md
- Modify: prototype/docs/figma-traceability.md
- Modify: prototype/docs/design-spec.md
- Modify: prototype/docs/figma-section1-frame-audit.md
- Modify: prototype/artifacts/verification-report.md
- Modify: prototype/tests/validate-delivery-docs.mjs

**Interfaces:**
- Consumes: final routes, state names, selectors, and events.
- Produces: field-level IT handoff and local/integration/out-of-scope acceptance matrix.

- [ ] **Step 1: Strengthen docs validation first**

Require:
- BRD route R3 bind → stores → appointment entry.
- Appointment submit/sync marked OUT OF SCOPE.
- Field rows for referral_id, invitee_lead_id, store_id, source, identity_mode, binding_status.
- Event rows for store_list_view, store_selected, appointment_page_view.
- No appointment submit/confirmed/synced event row.
- User-reference provenance for R2/R3/R4 and appointment.
- LOCAL PASS for page arrival, INTEGRATION REQUIRED for production interfaces, OUT OF SCOPE for submission/sync.

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-delivery-docs.mjs

- [ ] **Step 3: Update all documents**

Every field row retains screen/use case, direction, owner, source of truth, existing/new class, type, enum, nullable, PII/masking, validation, update trigger, fallback, and acceptance evidence. Appointment display fields are existing-flow display fields requiring IT interface/field evidence; no new appointment write field is created.

- [ ] **Step 4: Run GREEN**

    node prototype/tests/validate-delivery-docs.mjs
    node prototype/tests/validate-figma-source.mjs
    node prototype/tests/validate-inventory.mjs

- [ ] **Step 5: Commit**

    git add prototype/docs/brd-phase1.md prototype/docs/field-mapping.md prototype/docs/frontend-backend-contract.md prototype/docs/test-cases.md prototype/docs/figma-traceability.md prototype/docs/design-spec.md prototype/docs/figma-section1-frame-audit.md prototype/artifacts/verification-report.md prototype/tests/validate-delivery-docs.mjs
    git commit -m "docs: align handoff to referral appointment entry"

---

### Task 10: Rewrite MiniMax voiceover, subtitles, and capture path

**Files:**
- Create: prototype/docs/demo-voiceover-script.md
- Modify: /Users/christinaliu/Documents/Amplifon/demo/docs/demo_voiceover_script.md
- Modify: /Users/christinaliu/Documents/Amplifon/demo/docs/demo_recording_and_voiceover_v3.md
- Modify: /Users/christinaliu/Documents/Amplifon/demo/tools/capture_v3_keyframes.mjs
- Modify: /Users/christinaliu/Documents/Amplifon/demo/mobile/amplifon_referral2_mobile_demo.srt
- Modify: /Users/christinaliu/Documents/Amplifon/demo/pc/amplifon_referral2_pc_dashboard.srt
- Modify: prototype/tests/validate-delivery-docs.mjs

**Interfaces:**
- Consumes: validated selectors and routes.
- Produces: separate mobile and PC cue sheets and recording manifests.

- [ ] **Step 1: Add voiceover assertions**

    assert.match(voiceover, /王阿姨/);
    assert.match(voiceover, /李伯伯/);
    assert.match(voiceover, /上善若水/);
    assert.match(voiceover, /进入现有门店预约流程/);
    assert.match(voiceover, /本次演示到预约页面/);
    assert.doesNotMatch(mobileSection, /继续.*听力测试|已到店|已购机|推荐奖励.*到账/);
    assert.doesNotMatch(pcSection, /积分奖励已发放|PURCHASED|ISSUED/);

- [ ] **Step 2: Run RED**

    node prototype/tests/validate-delivery-docs.mjs

- [ ] **Step 3: Rewrite mobile cues to 105–120 seconds**

Exact order:

    王阿姨 R1 → legacy R2 → WeChat share → role card → 李伯伯 legacy R3
    → accept invite → referral store list → appointment entry and stop
    → role card → 王阿姨 legacy R4 BOUND/待测听
    → Service → Benefits → Points → Mall → Product → Confirm → redeemed balance

- [ ] **Step 4: Rewrite PC cues to 45–60 seconds**

Exact order: HQ KPI → five-level drilldown → Store lock → REF-DEMO-001 at BOUND → integration boundary. Do not repeat mobile screens or show reward issuance.

- [ ] **Step 5: Update capture_v3_keyframes.mjs**

Remove all hearing-test shots and AmplifonReferralDemo.advanceReferral calls. Add actual R3 verify, store select, appointment entry, R4 BOUND, Service, Benefits, Points, Mall, Product, Confirm, and redeemed balance captures. Seed PC only through BOUND.

- [ ] **Step 6: Keep tracked and local voiceover copies identical**

    cmp prototype/docs/demo-voiceover-script.md /Users/christinaliu/Documents/Amplifon/demo/docs/demo_voiceover_script.md

Expected: exit 0.

- [ ] **Step 7: Run GREEN and commit the tracked source**

    node prototype/tests/validate-delivery-docs.mjs
    git add prototype/docs/demo-voiceover-script.md prototype/tests/validate-delivery-docs.mjs
    git commit -m "docs: update the dual-video narration"

Record SHA-256 for the non-Git demo mirror, SRT files, and capture script in the implementation report.

---

### Task 11: Run full local verification and prepare publication

**Files:**
- Modify: prototype/artifacts/validation-output.txt
- Modify: prototype/artifacts/verification-report.md
- Modify: docs/superpowers/reports/2026-08-23-amplifon-referral-legacy-ui-appointment-entry.md

- [ ] **Step 1: Run focused validators**

    node prototype/tests/validate-referral-appointment-runtime.mjs
    node prototype/tests/validate-referral-legacy-fidelity.mjs
    node prototype/tests/validate-referral-runtime.mjs
    node prototype/tests/validate-click-chains.mjs
    node prototype/tests/validate-business-runtime.mjs
    node prototype/tests/validate-dashboard-drilldown.mjs
    node prototype/tests/validate-delivery-docs.mjs

- [ ] **Step 2: Run the complete suite in one persistent session**

    node prototype/tests/run-all.mjs

Expected: every registered validator exits 0 and validation-output.txt is freshly rewritten.

- [ ] **Step 3: Run publication safety**

    node prototype/tests/validate-publication-safety.mjs
    node prototype/tests/validate-outbound-scanner.mjs
    git diff --check

Scan the publication diff for machine paths, credentials, and forbidden business binaries.

- [ ] **Step 4: Restore unrelated generated artifacts**

Compare status against Task 1. Restore only proven-unrelated generated files; never restore the pre-existing QR work or the eight named acceptance images.

- [ ] **Step 5: Update and commit verification evidence**

    git add prototype/artifacts/validation-output.txt prototype/artifacts/verification-report.md docs/superpowers/reports/2026-08-23-amplifon-referral-legacy-ui-appointment-entry.md
    git commit -m "test: record referral appointment verification"

---

### Task 12: Publish GitHub Pages and run online acceptance

**Interfaces:**
- Consumes: exact reviewed HEAD.
- Produces: remote main at that SHA and verified public routes.

- [ ] **Step 1: Prove fast-forward safety**

    git fetch origin main
    git rev-list --left-right --count origin/main...HEAD
    git merge-base --is-ancestor origin/main HEAD

Expected: behind count 0 and ancestor check exit 0.

- [ ] **Step 2: Push exact HEAD**

    git push origin HEAD:main

- [ ] **Step 3: Bounded-poll HTTP 200**

Check root, prototype, R1, R2, R3, referral stores, appointment, R4, HQ Dashboard, and Store Dashboard.

- [ ] **Step 4: Run online Chrome smoke**

At 390 × 844, click the complete referral route, verify appointment entry, switch to Wang, inspect R4 BOUND, and complete points-mall redemption. At 1440 × 900, click HQ drilldown and verify Store lock with the same BOUND record.

- [ ] **Step 5: Record remote SHA and Gate G**

Record URL status and online clicks. Physical iOS/Android checks remain pending until supplied.

---

### Task 13: Generate separate mobile and PC recording packages

**Files:**
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/mobile_manifest.json
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/pc_manifest.json
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/keyframes/*.png
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/amplifon_mobile_referral_v4.mp4
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/amplifon_pc_dashboard_v4.mp4
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/qa_mobile/*.jpg
- Create/Modify: /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/qa_pc/*.jpg

**Interfaces:**
- Consumes: published pages, final cue sheet, and render_recording.
- Produces: two silent masters and QA evidence ready for MiniMax narration/music.

- [ ] **Step 1: Capture deterministic keyframes**

    node /Users/christinaliu/Documents/Amplifon/demo/tools/capture_v3_keyframes.mjs

Mobile manifest is 390 × 844 to 1080 × 1920. PC is 1440 × 900 to 1920 × 1080.

- [ ] **Step 2: Validate manifests**

Mobile contains no hearing-test shot and no post-BOUND referral shot. PC contains no mobile page and no PURCHASED/ISSUED seed.

- [ ] **Step 3: Render separate silent masters**

    /Users/christinaliu/Documents/Amplifon/demo/tools/render_recording /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/mobile_manifest.json /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/amplifon_mobile_referral_v4.mp4
    /Users/christinaliu/Documents/Amplifon/demo/tools/render_recording /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/pc_manifest.json /Users/christinaliu/Documents/Amplifon/demo/recordings/v4/amplifon_pc_dashboard_v4.mp4

- [ ] **Step 4: Extract QA frames and contact sheets**

Use the existing extract and contact-sheet tools at cue boundaries and around role switches, appointment entry, R4 BOUND, mall redemption, HQ drilldown, and Store lock.

- [ ] **Step 5: Inspect both masters**

Mobile is truly mobile, has fixed shell, readable R2/R3/R4, appointment-page stop, Wang/Li switches, and points redemption. PC is Dashboard-only. Record duration, resolution, frame rate, codec, blank-frame check, and stale-copy check.

- [ ] **Step 6: Package for MiniMax**

Deliver both MP4 files, both SRT files, voiceover Markdown, music prompts, contact sheets, and a cue-to-keyframe README.

---

## Final Acceptance

- [ ] R2, R3, and R4 match their approved legacy references.
- [ ] R3 has no hearing-test edge.
- [ ] Referral store selection reaches appointment entry; normal store selection does not.
- [ ] Appointment entry creates no appointment object, ID, submission, confirmation, or synchronization event.
- [ ] R4 and both Dashboards show the same REF-DEMO-001 at BOUND.
- [ ] Service hearing test remains independently clickable.
- [ ] Service → Benefits → Points → Mall → Product → Confirm → redeemed balance remains intact.
- [ ] Inventory is 20 mobile and 10 PC with zero broken/external references.
- [ ] Full local suite passes and named images have been manually inspected.
- [ ] GitHub Pages routes and online click paths pass.
- [ ] Physical iOS/Android checks remain explicitly pending.
- [ ] Mobile and PC recording masters are separate and ready for MiniMax.
