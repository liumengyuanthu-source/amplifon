# Task 8 — PC Dashboard Authorized Drilldown

## Delivered

- Rebuilt the two PC-only 1440×900 dashboards: `dashboard.html` is the HQ view and `dashboard_store.html` is the store view. Neither uses the mobile application shell.
- Implemented the local organization contract in `prototype/shared/ops-runtime.js`: `CN → EAST → EAST-1 → SHANGHAI → STORE-XUHUI-001`, corresponding to `HQ → REGION_GROUP → REGION → CITY → STORE`.
- HQ can enter only a direct child, return through the breadcrumb, and keeps the current scope synchronized across the KPI strip, funnel, organization control and referral evidence table. A non-child request returns `DRILLDOWN_LEVEL_MISMATCH` without changing state.
- Store view is hard-locked to `STORE-XUHUI-001`; it has no organization controls, no cross-store selector, and rejects an HQ promotion through `DASHBOARD_SCOPE_FORBIDDEN`. Its visible scope is only 徐汇门店.
- Referral ID, inviter, stage and reward status read from the existing `AmplifonDemoStore`. Known DemoStore values remain values; unintegrated aggregation, CRM, owner and audit fields read `待 IT 接口确认`.
- Removed dashboard references to periodic push, appointment and family coordination. The dashboard makes no CRM/SCRM claim.

## Test-driven evidence

1. RED: `node prototype/tests/validate-dashboard-drilldown.mjs` initially failed with six missing static contracts: HQ/store roots, prohibited copy and the three runtime APIs.
2. GREEN: the same test verifies the desktop roots, exact five-level direct-child path, breadcrumb scope synchronization, forbidden HQ→CITY jump, store lock, and DemoStore evidence persistence for both dashboards.
3. Regression RED: visual inspection exposed an HQ path in the store current-scope label. The test was extended to require `scopePath === STORE-XUHUI-001`; it failed with the exposed `CN/EAST/EAST-1/SHANGHAI/STORE-XUHUI-001` path. The runtime now emits only the authorized store path in a store session, and the focused test is green.

## Final verification

- `node prototype/tests/validate-dashboard-drilldown.mjs` — PASS.
- `node prototype/tests/validate-business-runtime.mjs` — PASS, including store dashboard reuse of `REF-DEMO-001` without HQ controls.
- `node prototype/tests/validate-responsive.mjs` — PASS at desktop 1440×900 and 125% font scale; 10 PC pages retain desktop layout.
- Persistent full-suite session `11840`: `node prototype/tests/run-all.mjs` — exit 0. Transcript refreshed at `prototype/artifacts/validation-output.txt`.
- `git diff --check` — exit 0.

## Visual evidence

- `prototype/artifacts/screenshots/dashboard-1440x900-default.png`
- `prototype/artifacts/screenshots/dashboard-1440x900-font-125.png`
- `prototype/artifacts/screenshots/dashboard-store-1440x900-default.png`

The implementation is an in-browser local prototype. CRM/SCRM, production authorization, metrics definitions, aggregation, report export, exception ownership and data freshness require IT confirmation and are intentionally not fabricated.
