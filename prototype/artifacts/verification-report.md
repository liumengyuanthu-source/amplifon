# Amplifon Phase 1 · Referral Legacy UI / Appointment Entry Verification

Date: 2026-08-23

Local verification base: `9521142`

Current qualification: `LOCAL PASS / PUBLICATION PENDING / PHYSICAL DEVICE PENDING`

## Result

The exact command `node prototype/tests/run-all.mjs` completed in one authorized persistent terminal with **21/21 registered validators at exit 0**, aggregate exit `0`, and an explicit terminal exit `0`. The generated transcript is [validation-output.txt](validation-output.txt).

The verified inventory is **20 mobile pages and 10 PC pages**. The referral route is:

```text
R1 → legacy R2 → legacy R3 → referral store list → appointment entry
```

The canonical record remains `REF-DEMO-001 / BOUND / NOT_ELIGIBLE / 0积分`. R4 shows 李伯伯“已绑定 / 待测听”; it has no member-facing progression control and makes no arrival, test, purchase, reward-issued, or reward-credit claim.

The appointment page is an entry boundary only. It displays the referral/store context and read-only existing-flow fields, emits one local `appointment_page_view`, and creates no appointment entity, ID, submit/confirmed/synced event, persisted appointment state, or production integration claim. Clicking the visible confirmation control provides boundary feedback only.

R2, R3, R4, and the appointment entry are `USER_REFERENCE` screens based on the four approved user-supplied images, not Figma nodes. Eight named referral/appointment acceptance PNGs remain the visual evidence set.

## Gate summary

| Gate | Status | Fresh evidence |
| --- | --- | --- |
| Publication safety / outbound | LOCAL PASS | `validate-publication-safety.mjs`, `validate-outbound-scanner.mjs`, and `git diff --check` exited 0; diff scan found no machine paths, credentials, outbound resources, or forbidden PPT/PPTX/XLS/XLSX/MOV/ZIP files. |
| Inventory / identity / shell | LOCAL PASS | 20 mobile, 10 PC, 374 local references, 0 broken links, 0 external URLs; GUEST/MEMBER/INVITEE privacy and mobile shell contracts passed. |
| Referral / appointment | LOCAL PASS | Legacy R2/R3/R4 browser fidelity and 预约入口 `LOCAL PASS`; full R1→appointment route, BOUND state, privacy, ordinary-store isolation, and no-submit boundary passed. |
| PC shared evidence | LOCAL PASS | HQ and Store views consume the same BOUND-only referral fact; `HQ → REGION_GROUP → REGION → CITY → STORE` drilldown and Store authorization lock passed. |
| Delivery documentation | LOCAL PASS | Seven Phase 1 handoff documents passed field/API/test/traceability gates. |
| Gate G publication / physical devices | PENDING | Task 12 must publish and smoke the current verified SHA. Physical iOS and Android records are still absent; emulation is not reported as device PASS. |

## Focused and full commands

All seven required focused commands exited `0` before the full run:

- `node prototype/tests/validate-referral-appointment-runtime.mjs`
- `node prototype/tests/validate-referral-legacy-fidelity.mjs`
- `node prototype/tests/validate-referral-runtime.mjs`
- `node prototype/tests/validate-click-chains.mjs`
- `node prototype/tests/validate-business-runtime.mjs`
- `node prototype/tests/validate-dashboard-drilldown.mjs`
- `node prototype/tests/validate-delivery-docs.mjs`

The final full transcript contains 21 `[exit 0]` records and no non-zero validator exit.

## Validator inventory

| # | Validator | Status |
| ---: | --- | --- |
| 1 | `validate-publication-safety.mjs` | PASS |
| 2 | `validate-outbound-scanner.mjs` | PASS |
| 3 | `validate-figma-source.mjs` | PASS |
| 4 | `validate-identity-states.mjs` | PASS |
| 5 | `validate-inventory.mjs` | PASS |
| 6 | `validate-mobile-contract.mjs` | PASS |
| 7 | `validate-me-experience.mjs` | PASS |
| 8 | `validate-click-chains.mjs` | PASS |
| 9 | `validate-qr-integrity.mjs` | PASS |
| 10 | `validate-shell-runtime.mjs` | PASS |
| 11 | `validate-responsive.mjs` | PASS |
| 12 | `validate-figma-responsive.mjs` | PASS |
| 13 | `validate-figma-fidelity.mjs` | PASS |
| 14 | `validate-commerce-runtime.mjs` | PASS |
| 15 | `validate-referral-runtime.mjs` | PASS |
| 16 | `validate-referral-appointment-runtime.mjs` | PASS |
| 17 | `validate-referral-legacy-fidelity.mjs` | PASS |
| 18 | `validate-dashboard-drilldown.mjs` | PASS |
| 19 | `validate-business-runtime.mjs` | PASS |
| 20 | `validate-delivery-docs.mjs` | PASS |
| 21 | `validate-final-cross-task.mjs` | PASS |

## Video and remaining gates

Two separate recording packages are prepared, not one mixed-aspect video:

- mobile: 116-second script/SRT and 17-shot browser-backed capture manifest;
- PC: 54-second script/SRT and 8-shot browser-backed capture manifest.

Rendering/recording remains a later task. Current publication to GitHub Pages, online route smoke, and physical iOS/Android acceptance are not part of this local PASS.

Production appointment fields/interfaces and CRM/SCRM/store-system acceptance remain `INTEGRATION REQUIRED`（接口联调后验收）; appointment submission and synchronization remain `OUT OF SCOPE`.

## Artifact discipline

Pre-test status was captured at base `9521142`. Unrelated tracked generated screenshots were restored after verification. The committed QR integration and eight named referral/appointment evidence images were not reset. Four redundant `figma-appointment-*` generator captures remain untracked and untouched for Task 12 disposition; no untracked file or user data was deleted.
