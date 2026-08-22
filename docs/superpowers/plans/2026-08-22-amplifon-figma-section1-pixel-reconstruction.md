# Amplifon Section 1 Pixel Reconstruction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 以 Figma Section 1 为视觉事实源逐张重构 19 个移动页面和 2 个 PC 看板，保留现有业务状态与点击链，并重新发布可真机浏览的 GitHub Pages 原型。

**Architecture:** 继续使用现有静态 HTML、共享 CSS、原生 JavaScript、DemoStore、Node 验证器和 Chrome/CDP 截图体系。新增逐图视觉合同和 Figma 基准资料，不改变路由；按首页、共享壳、移动业务域、PC、全量发布五个可独立验收的批次推进。

**Tech Stack:** HTML5、CSS3、原生 JavaScript、localStorage、Node.js、Chrome DevTools Protocol、GitHub Pages。

**Spec:** `prototype/docs/figma-section1-pixel-reconstruction-design.md`

## Global Constraints

- Figma Section `2813:4527` 是视觉事实源，Phase 1 范围和 DemoStore 是业务事实源。
- 正式首页不得包含预约日期、预约时间、返回按钮、帮助问号或等级标签。
- 375px 是像素基准，390px 和 430px 是响应式验收宽度，390px 另验收 125% 字体。
- 19 个移动页面均保持本地资源、完整返回和点击链；两个 PC 看板保持 1440×900 桌面结构。
- 触控目标至少 44×44px，核心正文至少 14px，紧凑标签至少 12px。
- 所有生产修改先有能够捕获当前偏差的失败测试，再实施最小变更。
- 每个批次保留当前截图并人工查看，不能只报告静态测试通过。
- 发布前运行完整验证、禁止外链扫描、绝对路径扫描、链接扫描和线上交互 smoke test。

---

### Task 1: Freeze the Per-Frame Audit Contract

**Files:**
- Create: `prototype/docs/figma-section1-frame-audit.md`
- Create: `prototype/tests/validate-figma-fidelity.mjs`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: page manifest, Figma source map, Section overview, current screen DOM.
- Produces: 21-row audit matrix and `validate-figma-fidelity.mjs` with page-specific structure and geometry contracts.

- [ ] Write the audit table with `screen`, `node`, `reference`, `required elements`, `current gap`, `status`, `screenshot evidence`.
- [ ] Write failing homepage assertions for no back/help/tier, exact greeting copy, service hero, three reward metrics, poster CTA, expiry pill, icon-only telephone and five SVG tabs.
- [ ] Register the validator in `run-all.mjs`.
- [ ] Run `node prototype/tests/validate-figma-fidelity.mjs` and preserve the expected RED output showing current homepage deviations.
- [ ] Commit the audit contract before production changes.

### Task 2: Rebuild the Homepage and Shared Mobile Chrome

**Files:**
- Modify: `prototype/screens/home.html`
- Modify: `prototype/shared/figma-section1.css`
- Modify: `prototype/shared/prototype-shell.css`
- Modify: `prototype/shared/prototype-shell.js`
- Modify: `prototype/shared/figma-state.js`
- Modify: `prototype/shared/demo-store.js`
- Test: `prototype/tests/validate-figma-fidelity.mjs`
- Test: `prototype/tests/validate-shell-runtime.mjs`
- Test: `prototype/tests/validate-identity-states.mjs`

**Interfaces:**
- Consumes: `AmplifonDemoStore`, Figma logo/photo/avatar/icons, page manifest.
- Produces: homepage reference state, three identity variants, exact shared tab/footer and icon-only phone control.

- [ ] Implement the 375px member homepage structure exactly in Figma order.
- [ ] Bind visual balance, expiry and reward display fields through DemoStore or a documented presentation rules object.
- [ ] Keep guest and invitee privacy states without altering the member visual skeleton unnecessarily.
- [ ] Update shared shell so root Tab pages omit back controls, detail pages retain visible back controls, and the phone control is icon-only.
- [ ] Run focused fidelity, shell, identity, business and responsive tests until GREEN.
- [ ] Capture and inspect home at 375, 390, 430, 390 font 125%, guest, member and invitee.
- [ ] Commit the homepage and shell batch.

### Task 3: Reconstruct the Core Service and Member Pages

**Files:**
- Modify: `prototype/screens/service.html`
- Modify: `prototype/screens/code.html`
- Modify: `prototype/screens/benefits.html`
- Modify: `prototype/screens/me.html`
- Modify: `prototype/screens/points.html`
- Modify: `prototype/screens/hearing-test.html`
- Modify: `prototype/shared/figma-section1.css`
- Test: `prototype/tests/validate-figma-fidelity.mjs`
- Test: `prototype/tests/validate-me-experience.mjs`
- Test: `prototype/tests/validate-business-runtime.mjs`

**Interfaces:**
- Consumes: shared shell, identity state, member data and local analytics.
- Produces: six Figma-aligned pages with existing selectors and actions preserved.

- [ ] Add page-specific failing structural and geometry assertions before each page change.
- [ ] Rebuild one page at a time in Figma order.
- [ ] Verify member, guest and invitee privacy after each private page.
- [ ] Preserve hearing test 3-question logic and disclaimer.
- [ ] Capture 375/390/430 and font-125 screenshots for every changed page and manually record results.
- [ ] Commit the service/member batch.

### Task 4: Reconstruct Stores, Products, and Commerce

**Files:**
- Modify: `prototype/screens/stores.html`
- Modify: `prototype/screens/store-detail.html`
- Modify: `prototype/screens/products.html`
- Modify: `prototype/screens/product-detail.html`
- Modify: `prototype/screens/mall.html`
- Modify: `prototype/screens/mall-product.html`
- Modify: `prototype/screens/mall-confirm.html`
- Modify: `prototype/screens/mall-address.html`
- Modify: `prototype/shared/figma-section1.css`
- Test: `prototype/tests/validate-figma-fidelity.mjs`
- Test: `prototype/tests/validate-commerce-runtime.mjs`
- Test: `prototype/tests/validate-business-runtime.mjs`

**Interfaces:**
- Consumes: DemoStore store/product/catalog/order/address records.
- Produces: Figma-aligned pages with no appointment creation and one consistent commerce transaction.

- [ ] Add failing page contracts for maps, filters, actions, product information, catalog, confirm and address layouts.
- [ ] Rebuild the pages in Figma order while preserving stable selectors.
- [ ] Verify store actions remain local-only and no appointment control exists.
- [ ] Verify guest/invitee product and commerce privacy.
- [ ] Verify one click creates one order and one points transaction with matching identifiers.
- [ ] Capture and inspect all default, action, member, guest and low-balance states.
- [ ] Commit the stores/products/commerce batch.

### Task 5: Reconstruct the Referral Journey

**Files:**
- Modify: `prototype/screens/r1.html`
- Modify: `prototype/screens/r2.html`
- Modify: `prototype/screens/r3.html`
- Modify: `prototype/screens/r4.html`
- Modify: `prototype/shared/referral-demo.js`
- Modify: `prototype/shared/figma-section1.css`
- Test: `prototype/tests/validate-figma-fidelity.mjs`
- Test: `prototype/tests/validate-referral-runtime.mjs`
- Test: `prototype/tests/validate-click-chains.mjs`

**Interfaces:**
- Consumes: DemoStore referral, share events, reward and identity boundary.
- Produces: Figma-aligned R1-R4 with four local share routes, invitee verification and same-record reward progress.

- [ ] Add failing visual contracts for the four frames and their states.
- [ ] Rebuild R1-R4 without reintroducing inviter/invitee privacy leakage.
- [ ] Keep all four share actions local and visible.
- [ ] Verify R3 completion routes to hearing, not member progress.
- [ ] Verify member R4 advances one record and writes one reward transaction.
- [ ] Capture and inspect R2 poster/modal, R3 invitee/bound and R4 created/rewarded.
- [ ] Commit the referral batch.

### Task 6: Calibrate the Two PC Dashboards

**Files:**
- Modify: `prototype/screens/dashboard.html`
- Modify: `prototype/screens/dashboard_store.html`
- Modify: `prototype/shared/ops-delivery.css`
- Modify: `prototype/shared/ops-runtime.js`
- Test: `prototype/tests/validate-dashboard-drilldown.mjs`
- Test: `prototype/tests/validate-figma-fidelity.mjs`

**Interfaces:**
- Consumes: organization hierarchy and DemoStore referral/reward record.
- Produces: two 1440×900 Figma-aligned PC views with HQ direct-child drilldown and store scope lock.

- [ ] Add failing 1440 geometry and information hierarchy assertions.
- [ ] Align navigation, filters, KPI cards, funnel, membership, ranking and report sections to the two Figma boards.
- [ ] Preserve HQ direct-child drilldown and store no-promotion permission boundary.
- [ ] Capture default, city/store drilldown, store default and store post-referral states at default and 125%.
- [ ] Run dashboard, business and responsive tests until GREEN.
- [ ] Commit the dashboard batch.

### Task 7: Final Visual Review, Documentation, and Publication

**Files:**
- Modify: `prototype/docs/figma-section1-frame-audit.md`
- Modify: `prototype/docs/figma-traceability.md`
- Modify: `prototype/artifacts/verification-report.md`
- Modify: `prototype/README.md`
- Modify: `prototype/artifacts/validation-output.txt`
- Modify: selected files under `prototype/artifacts/screenshots/`

**Interfaces:**
- Consumes: all page batches and validators.
- Produces: reviewed screenshot set, final report, clean commit and live URLs.

- [ ] Run focused fidelity and formal screenshot validators.
- [ ] Inspect every acceptance screenshot and fill the 21-row audit conclusion.
- [ ] Run the complete validator chain in authorized local Chrome and require all validators exit 0.
- [ ] Run forbidden extension, external URL, absolute path, broken link and diff checks.
- [ ] Commit only intended implementation, documentation and reviewed evidence.
- [ ] Fetch remote, require fast-forward, push `HEAD:main` and verify remote SHA.
- [ ] Poll GitHub Pages with a bounded retry loop.
- [ ] Run online 390px mobile smoke tests and 1440px PC smoke tests.
- [ ] Record iOS and Android physical-device rows as pending until actual devices are used.

