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
