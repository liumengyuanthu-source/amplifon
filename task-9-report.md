# Task 9 — Phase 1 Documentation and Field-Level Handoff

## Deliverables

- `prototype/docs/brd-phase1.md`: Phase 1 roles, scenarios, function list, boundaries and acceptance.
- `prototype/docs/field-mapping.md`: field-level dictionary with current/new mapping, PII, validation and fallback, plus the IT/群脉 field checklist.
- `prototype/docs/frontend-backend-contract.md`: client operation direction, local state/event mapping and I-01 to I-06 integration gates.
- `prototype/docs/test-cases.md`: `LOCAL PASS` / `INTEGRATION REQUIRED` / `OUT OF SCOPE` matrix and evidence closure rules.
- `prototype/docs/figma-traceability.md`: Figma node → HTML selector → state/contract → test mapping.
- `prototype/tests/validate-delivery-docs.mjs`, registered in `prototype/tests/run-all.mjs`.

## TDD evidence

- RED: `node prototype/tests/validate-delivery-docs.mjs` initially failed on `brd-phase1.md exists` because all five delivery documents were absent.
- GREEN: after the documentation implementation, the same validator reported `PASS 5 Phase 1 handoff documents; PASS field/API/test/traceability gates`.

## Fresh verification evidence

- Focused/static: `node prototype/tests/validate-delivery-docs.mjs`, `node prototype/tests/validate-figma-source.mjs`, and `git diff --check` exited 0.
- Full persistent: `node prototype/tests/run-all.mjs` exited 0. It ran the existing publication, outbound, source, identity, inventory, mobile, runtime, responsive, commerce, referral, dashboard and business validators, followed by the new delivery-docs validator.
- Generated validation transcript and four updated screenshots were restored after the run so this task commits only documentation and its validator.

## Integration status

The prototype remains `LOCAL PASS` only. I-01 identity/privacy, I-02 retained domains, I-03 redemption atomicity, I-04 referral facts, I-05 PC authorization/audit and I-06 events/reports remain `INTEGRATION REQUIRED` until the named Amplifon IT / 群脉 Owner provides the required evidence. The documentation intentionally does not invent a production URL, field name, system Owner or API authorization model.
