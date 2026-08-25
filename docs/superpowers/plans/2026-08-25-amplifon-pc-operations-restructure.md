# Amplifon PC Operations Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Rebuild the PC prototype into an auditable four-layer operations experience covering business dashboards, native We分析 framing, SCRM operations, and on-demand reporting.

**Architecture:** Keep the current static HTML/local-JavaScript prototype and reuse `AmplifonDemoStore`. Centralize role-aware navigation and reusable filter/report interactions in the shared ops layer. Preserve the existing dashboard scope runtime while simplifying the hierarchy contract to four user-facing levels.

**Tech Stack:** Static HTML, CSS, browser JavaScript, Chrome CDP validators.

**Spec:** `docs/superpowers/specs/2026-08-25-amplifon-pc-operations-restructure-design.md`

## Global Constraints

- No production CRM/SCRM or We分析 data may be invented.
- We分析 is framed as a native platform capability, not a newly built dashboard.
- Headquarters drilldown is exactly 总部 → 大区 → 城市 → 门店.
- Store scope cannot promote to headquarters or another store.
- Reports are on-demand only; scheduled push/subscription is prohibited.
- Existing mobile pages and unrelated dirty screenshot artifacts must not be modified.

---

### Task 1: PC information architecture contract

**Files:**
- Create: `prototype/tests/validate-pc-operations-restructure.mjs`
- Modify: `prototype/tests/run-all.mjs`

**Interfaces:**
- Consumes: rendered PC pages and shared navigation.
- Produces: a browser/static gate for roles, routes, data boundaries, filters, tabs, and report controls.

- [x] Write assertions for the four-layer nav, four-level hierarchy, no store We分析, IT grouping, no ambassador dashboard, and no scheduled push.
- [x] Run `node prototype/tests/validate-pc-operations-restructure.mjs` and record the expected failures.
- [x] Register the validator after production implementation is green.

### Task 2: Shared PC shell and hierarchy

**Files:**
- Modify: `prototype/shared/ops-module.js`
- Modify: `prototype/shared/ops-module.css`
- Modify: `prototype/shared/organization-hierarchy.js`
- Modify: `prototype/shared/ops-runtime.js`
- Modify: `prototype/screens/dashboard.html`
- Modify: `prototype/screens/dashboard_store.html`

**Interfaces:**
- Consumes: scope query and `AmplifonDemoStore` records.
- Produces: role-aware navigation and HQ → region → city → store drilldown.

- [x] Implement grouped headquarters/store/IT navigation with real routes.
- [x] Collapse the user-facing hierarchy to four levels while retaining stable store IDs.
- [x] Update dashboard labels, summaries, breadcrumbs, and scope evidence.
- [x] Run the PC restructure and dashboard drilldown validators.

### Task 3: We分析 native-capability page

**Files:**
- Modify: `prototype/screens/analytics.html`
- Modify: `prototype/shared/referral-ops.js`

**Interfaces:**
- Consumes: local share events only as an event-schema illustration.
- Produces: We分析-like native capability framing and Amplifon event-code mapping.

- [x] Recreate the provided We分析 platform-data layout using local HTML/CSS and Amplifon content.
- [x] Add native KPI/trend tabs and a separate event mapping panel.
- [x] Mark event results/export/API as pending IT confirmation and prevent external calls.
- [x] Run the PC restructure validator.

### Task 4: SCRM rewards and member operations

**Files:**
- Modify: `prototype/screens/store-workbench.html`
- Modify: `prototype/screens/rewards.html`
- Modify: `prototype/screens/members.html`
- Modify: `prototype/shared/referral-ops.js`

**Interfaces:**
- Consumes: `AmplifonDemoStore` relationships and transactions.
- Produces: filterable overview, detail tabs, tier summaries, and update records.

- [x] Add organization/tier/date/status filters and reward KPI summaries.
- [x] Separate reward ledger and referral relationship evidence with a spaced tabbed section.
- [x] Replace L1–L4 copy with 玲珑/银卡/金卡/复聪大使 and add tier-update events.
- [x] Run the PC restructure and business runtime validators.

### Task 5: Report Center and IT-only pages

**Files:**
- Modify: `prototype/screens/reports.html`
- Modify: `prototype/screens/rules.html`
- Modify: `prototype/screens/exceptions.html`
- Modify: `prototype/screens/ambassadors.html`

**Interfaces:**
- Consumes: selected organization/time/activity/metric filters.
- Produces: local template/report feedback with no scheduled push.

- [x] Build organization multi-select, date/activity filters, and default-checked metric groups.
- [x] Add local template download and Excel generation feedback.
- [x] Move rule/exception copy to IT role and turn ambassador page into a superseded redirect/explanation.
- [x] Run the PC restructure validator and outbound scanner.

### Task 6: Documentation and PC narration

**Files:**
- Modify: `prototype/docs/brd-phase1.md`
- Modify: `prototype/docs/frontend-backend-contract.md`
- Modify: `prototype/docs/test-cases.md`
- Modify: `prototype/docs/demo-voiceover-script.md`

**Interfaces:**
- Consumes: verified page contracts.
- Produces: source boundaries, integration gates, test cases, and a revised PC video story.

- [x] Document We分析/SCRM/IT/report ownership and pending integration evidence.
- [x] Update PC narration to cover the four layers and actionable insights.
- [x] Run `node prototype/tests/validate-delivery-docs.mjs`.

### Task 7: Visual and runtime acceptance

**Files:**
- Modify: `prototype/design-qa.md`
- Modify: affected PC screenshots under `prototype/artifacts/screenshots/` only after review.

**Interfaces:**
- Consumes: final local prototype.
- Produces: 1440×900 default/125% evidence and a local preview.

- [x] Run focused PC validators and capture reference/implementation comparison images.
- [x] Review dashboard, We分析, rewards, members, reports, rules, and exceptions at 1440×900.
- [x] Fix P0/P1/P2 findings and repeat comparison until `final result: passed`.
- [x] Run the full validator suite and keep the preview server running for user review.
