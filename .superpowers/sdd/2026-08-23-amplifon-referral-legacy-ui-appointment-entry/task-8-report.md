# Task 8 Report — Legacy Visual and Responsive Gates

## Outcome

Task 8 adds a focused browser validator for R2, R3, R4, and the referral appointment entry; closes stale R2/R3/R4 clauses in both responsive matrices; generates the eight named acceptance captures; and registers the referral appointment and legacy fidelity validators after focused GREEN runs.

## Test-first evidence

- RED: `node prototype/tests/validate-referral-legacy-fidelity.mjs` failed on the missing R3 `data-invitee-landing` contract. A duplicate-control helper false positive was also identified and corrected.
- Minimal production correction: added `data-invitee-landing` to the existing R3 legacy hero.
- GREEN: the new validator proves origin and scroll-end width, fixed shell stability, fixed-control overlap, 125% 14/12px text floors, 44px major controls, canonical R4 `data-referral-record`, referral appointment context, and appointment tab-bar absence.

## Controlled responsive fixes

- Replaced stale R2 `.share .btn-primary` and R3 `.bind .btn-primary` contracts with the legacy share-channel and verification selectors.
- Added appointment coverage to both responsive matrices and changed R4 focus to `data-referral-record`.
- Classified the reference's 12–13px legacy supporting copy as compact labels while retaining the 12px minimum.
- Diagnosed the store-workbench 125% report: 1425px was both document and client width under a 1440px viewport because of the vertical scrollbar. This was deterministic underfill, not horizontal overflow; the PC gate now compares scroll width with document client width while mobile still requires exact viewport equality.
- Anchored the appointment 400 control inside the centered desktop stage.
- Reduced only the dashboard `reward-status` value from 22px to 21px so `NOT_ELIGIBLE` fits at 125%; data and the five-column layout are unchanged.

## Verification

- `node prototype/tests/validate-referral-appointment-runtime.mjs` — PASS.
- `node prototype/tests/validate-referral-legacy-fidelity.mjs` — PASS; eight named PNGs refreshed.
- `node prototype/tests/validate-responsive.mjs` — PASS; 20 mobile pages and 10 PC pages.
- `node prototype/tests/validate-figma-responsive.mjs` — PASS; 20 mobile pages, 375/390/430 acceptance, desktop stage, and 125% font scale.
- `node prototype/tests/validate-qr-integrity.mjs` — PASS; 45 × 45 QR matrix with 688 dark modules plus member/referral presentation.
- Full suite intentionally not run; reserved for Task 11.

## Visual QA

All eight named captures were inspected once in a combined reference/implementation sheet. Hierarchy, spacing, color, typography, image/QR integrity, labels, BOUND state, scroll reachability, fixed controls, and appointment no-tab-bar behavior passed. See `task-8-design-qa.md`; `final result: passed`.

## Scoped files

- New validator and eight named evidence PNGs.
- Responsive/Figma-responsive matrices and run-all registration.
- Exact R3 selector, appointment staged 400 geometry, and shared PC KPI typography fixes.
- Verified pre-existing QR integration: `prototype/assets/demo-qr.svg`, `prototype/screens/code.html`, and `prototype/tests/validate-qr-integrity.mjs`.

## Fix Round 1 — Review Gate Strengthening

- Tightened PC overflow to require both `documentClientWidth <= innerWidth` and `scrollWidth <= documentClientWidth`, with no pixel tolerance.
- Strengthened the legacy gate at both origin and scroll end to enumerate visible app content, require non-empty content and persistent-shell regions, and compare that content with the fixed header, footer, and support control. The sole named overlay exclusion is the appointment support control over the safe hero-photo corner; CTAs and other content remain protected.
- Mutation RED proof: temporarily moved the appointment support control over the form/CTA region. The strengthened gate failed with four explicit support-vs-content overlaps across 390px and 430px appointment states. The mutation was then removed.
- Restored `node prototype/tests/validate-referral-legacy-fidelity.mjs` — PASS; overflow 0, overlap 0, fixed shell stable, eight named PNGs refreshed.
- `node prototype/tests/validate-responsive.mjs` — PASS under the strict PC comparison; viewport overflow 0 and no source defect exposed.
- `node prototype/tests/validate-figma-responsive.mjs` — PASS; 20 mobile pages plus 375/390/430 acceptance, desktop stage, and 125% font scale. The initial sandboxed Chrome-debugger launch was unavailable; the same focused validator passed when rerun with browser-launch permission.
- No production source change was required in this fix round. Full suite remains intentionally deferred to Task 11.
