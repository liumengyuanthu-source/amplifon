# Task 6 — Points and Mall Redemption Report

## Scope

- Unified the local-demo commerce contract around `SKU-DRYBOX-001` at 1,200 points.
- Added the masked `ADDR-DEMO-01` fixture for 王阿姨: `138****8826`, 上海市 徐汇区, `***路 **号`.
- Rebuilt points, mall, product, confirmation, and address screens with the Section 1 shell and tokens.
- Enforced member-only redemption and one-to-one, replay-safe order/points transactions.

## TDD evidence

- **RED:** `node prototype/tests/validate-commerce-runtime.mjs` failed with missing `[data-sku="SKU-DRYBOX-001"]` before the commerce UI/state implementation.
- **GREEN:** the same validator passed the canonical SKU/price/address contract, 1,260 → 60 balance mutation, one order plus one matching transaction, insufficient-points rejection, and guest/invitee protection.

## Visual and responsive evidence

- Reviewed `mall-confirm-390x844-default.png` and `mall-confirm-390x844-font-125.png` after the responsive validator: Section 1 shell, fixed action region, 44px confirmation control, and scrollable content rendered without visible horizontal overflow or fixed-control overlap.
- Focused commerce, existing business, shell, and responsive validators were run before final full verification. The final `node prototype/tests/run-all.mjs` completed with exit code 0.

## Boundaries and concerns

- All redemption, address, stock, order, and balance behavior is explicitly **local demo** state. Production order creation, inventory validation, address service, and points ledger remain **待 IT 接口对接**.
- The fixed demo fixture intentionally permits one canonical drybox redemption per reset state; this is idempotency protection for the prototype, not a production order policy.

## Commit

Implementation commit: `1c1ec088d8ac92e4ef3f70076eabc4a5708d8fef` (`feat: align points mall and redemption state`).

## Fix Round 1 — privacy and transaction-test hardening

### RED evidence

- The strengthened `validate-commerce-runtime.mjs` failed with 58 observable violations on the prior implementation: guest/invitee direct routes showed the mall balance, confirmation address and before/after balance, and the masked address fixture; deterministic verification/return states and the low-balance query UI were absent.
- The original direct-route reproduction also showed that `aria-disabled="true"` did not set the confirmation button's native `disabled` property.

### GREEN evidence

- Direct `?identity=guest` and `?identity=invitee` browser navigation now gates `mall`, `mall-confirm`, `mall-address`, and `points`: all checked member selectors and fixture text are non-visible; public catalog browsing remains available; each gated screen has a verification/return state; the confirm control has native `disabled === true`.
- The revised duplicate submission test performs a real button submission, immediately attempts the public confirmation API before the 160ms processing delay ends, and verifies exactly one order and one ledger transaction with the same order ID. Refresh/return remains separately asserted.
- `?identity=member&fixture=low-balance` is an ephemeral view-only fixture. A real confirmation click yields a visible insufficient-points result with zero orders/transactions, while the next normal member route remains at 1,260 points.
- Focused commerce, identity, business, shell, and responsive checks passed. The final `node prototype/tests/run-all.mjs` completed with exit code 0.

### Visual and artifact handling

- Reviewed final `mall-confirm` 390px default and 125% captures: non-member direct entry shows only the verification state, public product card, disabled control, and fixed shell; no private fixture is visible and responsive validation found no overflow or fixed-control collision.
- Restored the review/test-generated screenshot set and validation transcript before committing.

Fix Round 1 implementation commit: `c27f7e9ec3cc33783398d373f21c6c7659c29e58` (`fix: gate commerce member data and replay states`).
