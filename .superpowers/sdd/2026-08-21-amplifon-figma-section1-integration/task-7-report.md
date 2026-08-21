# Task 7 — Referral R1–R4 Demonstration Report

## Scope

- Completed the local R1–R4 referral demonstration with one canonical relationship: `REF-DEMO-001`, inviter `MEM-WANG-001`, and invitee lead `LEAD-DEMO-001`; R1’s invitation-progress card reads the same state rather than a separate hard-coded record.
- R2 displays 王阿姨 only as the poster display salutation and keeps CRM name independent; four local-only channels are available: `WECHAT_FRIEND`, `MOMENTS_POSTER`, `SAVE_POSTER`, and `COPY_CODE`.
- R3 is an invitee landing route (`?invitee=1`) for 李伯伯 / 微信昵称上善若水, with explicit privacy copy, local last-four verification, deterministic failure-to-store feedback, and mock authorization/binding.
- R4 renders store-backed binding → arrival → hearing test → purchase progress and issues a single +500 reward into the shared points transaction ledger.

## TDD evidence

- **RED:** `node prototype/tests/validate-referral-runtime.mjs` failed in Chrome before implementation because `AmplifonReferralDemo.shareReferral` did not exist.
- **GREEN:** the same browser validator passes all four channels, focus movement/restore, local-only analytics, separated poster identity, invitee failure/success binding, ordered stage transitions, refresh-safe state, and one-reward ledger idempotency.

## Privacy and local-only boundaries

- Invitee binding preserves `mode: INVITEE`, `crmCustomerName: null`, and no member-private account fields. The inviter’s CRM name is never copied from the poster or shown on the invitee landing page.
- Share actions record local analytics only. The referral runtime does not call Web Share, clipboard, download, WeChat, phone, map, or network APIs.
- The R3 route only activates invitee identity for `?invitee=1`; ordinary R1 progress navigation keeps the existing member session intact for the rest of the demo.

## Visual and responsive evidence

- Reviewed `r2-share-modal-390x844.png`: Figma shell, local-only share dialog, four 44px-or-larger actions, and no toast overlap.
- Reviewed `r3-invitee-bound-390x844.png`: 李伯伯 / 上善若水, masked local verification, bound state, and explicit privacy boundary.
- Reviewed `r4-rewarded-390x844.png`: canonical relationship IDs, completed progress, and the single +500-points reward status.
- Persistent-PTY `node prototype/tests/run-all.mjs` completed with exit code 0, including the 19-page responsive 390/430/desktop-stage and 125% font checks; its transcript and screenshot artifacts were refreshed.

## Production boundary

This is a local prototype only. CRM/SCRM binding, real sharing, reward settlement, identity verification, purchase confirmation, points ledger posting, and dashboard integration remain interface-integration work, not production capability.

## Fix Round 1

- **RED → GREEN consumer evidence:** strengthened `validate-referral-runtime.mjs` first failed with the duplicate R3 CTA and missing referral ledger rendering; after the fix it passes the mobile flow plus Points, PC Rewards, and PC Analytics consumer checks.
- **One reward record:** the idempotent local `referral_reward` transaction is now `POINTS-DEMO-001` / `REF-DEMO-001` / `REWARD-DEMO-001`, renders as `推荐有礼奖励 +500` in Points, and is read unchanged by the PC rewards record. A missing record renders an explicit pending/empty state.
- **One share schema:** the four local actions write canonical `shareEvents` with only `WECHAT_FRIEND`, `MOMENTS_POSTER`, `SAVE_POSTER`, and `COPY_CODE`; the PC analytics view consumes those same records, so four actions yield the share KPI of 4 and one count per channel. `SAVE_ALBUM` is not used.
- **Privacy and CTA:** R3 has one real verification button on the shared verification path. Copy consistently says local-only and that no CRM member profile is created; invitees still cannot view inviter points.
- **Validation/visuals:** focused referral, business, click-chain, shell, and responsive validators completed with exit 0. Reviewed refreshed R2 share modal, R3 invitee-bound, and R4 rewarded screenshots; responsive wrote its screenshot artifact set. Final persistent-PTY `node prototype/tests/run-all.mjs` session `87062` completed with explicit exit code 0 and refreshed `prototype/artifacts/validation-output.txt`.

## Fix Round 2 — Legacy v2 reward migration

- **RED → GREEN:** the focused browser validator directly seeded the pre-fix persisted v2 record (`type: earn`, `reason: referral_reward`) without resetting it. It first failed at the expected normalization timeout, then passed after the store-load migration.
- **Canonical state of truth:** `load()` now normalizes recognized legacy referral transactions in place and immediately persists the v2 record as `type: referral_reward`, `REWARD-DEMO-001`, `orderId: null`, canonical inviter/invitee IDs, and a numeric point amount. The persisted balance remains unchanged and `issueReferralReward()` recognizes the normalized record without creating a second transaction.
- **Consumer proof:** the same seeded record renders `推荐有礼奖励` / `REF-DEMO-001` in member Points and the matching ID-bearing row in PC Rewards. Focused referral, identity/migration, and business checks passed; no layout changed. Final persistent-PTY `node prototype/tests/run-all.mjs` session `14180` completed with explicit exit code 0 and refreshed validation/screenshot artifacts.
