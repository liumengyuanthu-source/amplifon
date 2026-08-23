# Referral → Appointment Boundary Contract

## RED evidence

Command:

```text
CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node prototype/tests/validate-referral-appointment-runtime.mjs
```

Exit code: `1`

Exact attributable failures:

```text
AssertionError [ERR_ASSERTION]: Referral appointment boundary violations (3):
- referral → appointment journey: Error: selector is not visible: [data-share-channel="WECHAT_FRIEND"]
    at <anonymous>:8:15
    at <anonymous>:11:7
- appointment confirmation boundary: appointment page timeout; last value: false
- R4 visible controls must not advance beyond BOUND (got {"initialStage":"BOUND","controls":[0],"afterEach":["ARRIVED"]})

3 !== 0
```

These failures are product-behavior failures: the current R2 does not expose the required visible legacy share-channel control, `appointment.html` does not yet exist, and the current R4 control advances a BOUND referral to ARRIVED.

## Boundary summary

The validator defines the browser-backed R1 → R2 → R3 → stores → appointment contract, including BOUND state identity, store and lead IDs, no appointment object, exactly one appointment page-view event, and no appointment submit/confirm/sync events. It also checks guest/invitee R4 privacy, ordinary store-selection isolation, appointment confirmation as feedback-only with unchanged state and events, and every distinct visible R4 control without stage advancement.

The validator remains intentionally unregistered in `prototype/tests/run-all.mjs` until production behavior is implemented and the focused contract is GREEN.
