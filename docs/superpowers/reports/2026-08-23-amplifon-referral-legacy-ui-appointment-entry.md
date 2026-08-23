# Referral legacy UI and appointment-entry local verification

Date: 2026-08-23

Base: `9521142`

## Verified outcome

Task 11 completed the required local publication gate. Seven focused validators exited `0`. The final exact `node prototype/tests/run-all.mjs` run then recorded **21/21 validators at exit 0**, aggregate exit `0`, in one authorized persistent terminal that was explicitly exited with status `0`.

The current prototype inventory is **20 mobile pages / 10 PC pages**. The canonical referral route reaches `R3 BOUND → referral stores → appointment entry`; `REF-DEMO-001` remains `BOUND`, R4 reads 李伯伯“已绑定 / 待测听”, and HQ/Store show `NOT_ELIGIBLE / 0积分`. No arrival, test, purchase, reward issuance, or referral reward credit is claimed.

The appointment screen is display-only page arrival. It does not create an appointment object or ID, persist appointment state, emit submit/confirmed/synced events, or claim CRM/SCRM/store-system synchronization. Its visible confirmation control only returns the documented local boundary message.

R2/R3/R4 and appointment remain `USER_REFERENCE` surfaces. The eight named acceptance images and the prior QR integration were preserved.

## Verification corrections

The first full run exposed two stale validator contracts:

- `validate-figma-fidelity.mjs` still required the superseded newer-Figma R2/R3 hierarchy;
- `validate-final-cross-task.mjs` still required a historical 19-page literal.

Under controller-authorized test-only scope, the validators were changed to enforce the approved legacy R2/R3 copy, controls, no-hearing edge, `USER_REFERENCE` provenance, and the authoritative 20-mobile/10-PC documentation facts. Both passed focused.

An exact follow-on sequence reproduced a query-navigation race in `validate-referral-appointment-runtime.mjs`: the helper could observe the new query string while still evaluating the old document, so a share or R4 test selector was intermittently absent. The test helper now marks the old document, waits for document replacement, completed loading, shell readiness, and DemoStore, then stabilizes before interaction. The reproducing `validate-figma-fidelity.mjs → validate-referral-appointment-runtime.mjs` sequence passed after the test-only fix.

No production file was changed to satisfy stale or transient test expectations.

## Fresh evidence

- Focused referral/appointment/legacy/referral/click/business/dashboard/docs validators: `7/7`, exit `0`.
- Full registered suite: `21/21`, exit `0`; transcript contains 21 `[exit 0]` lines and no non-zero exit.
- `validate-publication-safety.mjs`: exit `0`.
- `validate-outbound-scanner.mjs`: exit `0`.
- `git diff --check`: exit `0`.
- Publication diff scan: no machine-local paths, credential patterns, outbound resources, or forbidden PPT/PPTX/XLS/XLSX/MOV/ZIP artifacts.

## Recording and publication readiness

Two separate video packages are prepared: mobile is 116 seconds with a 17-shot capture manifest; PC is 54 seconds with an 8-shot capture manifest. They remain separate mobile and PC deliverables; no mixed-aspect combined video is claimed or prepared.

Task 12 still owns publication of the verified SHA and online route smoke. Gate G is not complete: physical iOS and Android device/browser/time/URL/result/screenshot records remain pending, and mobile emulation is not substituted for physical-device PASS.

## Artifact reconciliation

Status and SHA-256 values were captured before verification. Unrelated tracked generated screenshots were restored after the run. The pre-existing QR/R2/code screenshot work, the committed QR integration, and the eight named referral/appointment images were not reset. Four untracked `figma-appointment-*` generator products were left untouched for Task 12 disposition. No untracked file or user data was removed.
