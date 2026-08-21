# Phase 1 前后端、事件与状态对接契约

## 1. 契约原则

本文件不声明已存在的生产 URL 或已批准的群脉 API。下表的 **client operation** 是前端需要的能力名，`GET / POST` 是期望读/写方向；实际 path、host、鉴权、字段名称和 Owner 均为 `PENDING_INTEGRATION`，由 Amplifon IT 确认。群脉客户直签，供应商接口接入由客户与群脉协同确认。

统一响应至少应携带 `request_id`、`correlation_id`、`status`、`as_of`、`source`、`data`、`errors[]`；写入需 `Idempotency-Key`。客户端不根据昵称、姓名、页面点击或演示阶段决定会员、保护期、奖励或权限。

## 2. 当前可运行本地契约与未来接口方向

| Client operation / direction | Screen & selector | Request minimum | Response/state mapping | Local implementation | Production status / Owner |
|---|---|---|---|---|---|
| identity.verify · POST | R3 `[data-referral-verify]` | `phone_last4`（演示）；真实授权凭据待确认 | success→`binding_status=PENDING_VERIFICATION`；`MEMBER_NOT_FOUND`→联系门店 | `AmplifonMockApi.request('identity.verify')`; only `8826` succeeds | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| member.context · GET | home/me `[data-display-salutation]` | access token | `member_id`、昵称、展示称呼、等级、binding status | `AmplifonDemoStore.getDisplayIdentity()` | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| member.code read/refresh · GET / POST | code page | member context; refresh idempotency | code status/expiry/reason code | prototype only | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| service/product/hearing read · GET | service/products/hearing | member context, resource ID | retained-domain summary/detail | page-local demonstration state | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| stores read / intent · GET / POST | stores `[data-store-action]` | city/query/store_id; action type | store list/detail or `intent_id` | `store.intent` local mock | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| points ledger · GET | points `[data-points-ledger]` | member context, cursor | balances and transactions | `points` in DemoStore | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| mall catalog/address · GET / POST | mall/address selectors | SKU/address ID | catalog, masked address, validity | `mall.catalog`/`mall.addresses` in DemoStore | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| redemption · POST | confirm `[data-confirm]` | `sku_id`,`qty`,`address_id`,`Idempotency-Key` | order ID, ledger delta, stock/insufficient errors | `redeemPoints()`; legacy `createRedemption` mock | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| referral invitation/share · POST | R1/R2 `data-action="share"` | inviter ID, share channel, rule version | `referral_id`/share event; display-safe invitation | `recordShare()` and `shareEvents[]` | PENDING_INTEGRATION / Amplifon IT + 群脉确认 Owner |
| referral eligibility/bind · POST | R3 verify control | invitation/relation ID, authorized recipient identity, `Idempotency-Key` | eligible/reason code; relationship IDs; `binding_status` | `identity.verify` then `referral.bind` local mocks | PENDING_INTEGRATION / Amplifon IT + 群脉确认 Owner |
| referral progress/reward · GET / POST event | R4/points/rewards | `referral_id`, event source, occurrence time | stage, source event, reward status/transaction | `advanceReferral()`/`issueReferralReward()` only local | PENDING_INTEGRATION / Amplifon IT + 群脉确认 Owner |
| analytics event · POST | all local events / PC analytics | event name, occurred_at, screen ID, relation IDs | acceptance/rejection + event ID | `AmplifonAnalytics.track()`→DemoStore only | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| organization context/KPI · GET | dashboard scope selectors | actor role, scope node ID | direct children, scope lock, metrics `as_of` | `ops-runtime.js` local fixture | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| PC action/audit/report · POST / GET | PC actions and report module | role, scope, reason, Idempotency-Key | result, audit ID, permitted export | visual demo only | PENDING_INTEGRATION / Amplifon IT 确认 Owner |

## 3. State and event mapping

| UI action | Current state transition | Local event/evidence | Integration truth required |
|---|---|---|---|
| `?identity=guest/member/invitee` | `setIdentity(GUEST/MEMBER/INVITEE)` | `identity.mode`; private modules toggle | Token-to-member mapping, consent, account switching |
| verify member | guest/invitee→member via `verifyMember()` | `identity_verify_demo` | Identity verification response and privacy consent |
| R2 share channel | CREATED→SHARED once | `shareEvents[]`, `share_click` | WeChat/share delivery; never infer delivery from a click |
| R3 successful validation | SHARED→VIEWED→AUTHORIZED→BOUND | `referral_phone_verified`, `referral_bound`; `LEAD-DEMO-001` | Eligibility/duplicate/protection decision and real lead ID |
| R4 progression | BOUND→ARRIVED→TESTED→PURCHASED | local stage records; one `referral_reward_issued` | CRM/store/群脉 source events, reward rule/ledger/chargeback |
| mall confirm | balance decreases and a local order is inserted | `mall_redemption_confirm`; `ORDER-DEMO-*` | Atomic inventory + address + points + order transaction |
| HQ drilldown/store view | `orgScope` changes only by direct child / store stays locked | scope/breadcrumb DOM and same referral evidence | Backend RBAC, permitted direct children, KPI source/as-of |

### Canonical local states

- identity mode: `GUEST | MEMBER | INVITEE`; binding status: `UNBOUND | PENDING_VERIFICATION | BOUND`.
- referral stage: `CREATED | SHARED | VIEWED | AUTHORIZED | BOUND | ARRIVED | TESTED | PURCHASED`. Production reward and clawback state names are IT-confirmed, not invented here.
- commerce: `MEMBER_VERIFICATION_REQUIRED`、`INSUFFICIENT_POINTS`、`SKU_NOT_AVAILABLE`、`INVALID_QUANTITY`; UI retains input and does not claim a real order.
- error mapping: `MEMBER_NOT_FOUND`→联系门店；duplicate/protection/permission/timeout must be exact backend codes and user messages supplied by IT.

### Organization authorization rule

The required hierarchy is `GLOBAL → REGION → AREA → CITY → STORE`. The organization response must return only permitted direct children for the selected node; a STORE response must be scope-locked with no children. A client-supplied cross-level or unauthorized scope must be rejected by the service and audited. `ops-runtime.js` demonstrates this rule locally but does not establish production authorization.

## 4. Mandatory integration gates

| Gate | Owner | Entry criteria | Evidence to close |
|---|---|---|---|
| I-01 Identity/privacy | Amplifon IT 确认 Owner | test account, consent and token model agreed | masked request/response, revoke/switch/403 screenshots and correlation IDs |
| I-02 Existing retained domains | Amplifon IT 确认 Owner | product/store/hearing/points API field mapping signed | example/empty/error responses mapped to pages |
| I-03 Redemption atomicity | Amplifon IT 确认 Owner | ledger, stock, address, order and idempotency design approved | same-key retry produces one order/one deduction; insufficient stock/balance evidence |
| I-04 Referral facts | Amplifon IT + 群脉确认 Owner | relationship IDs, protection, consent, rules and source events agreed | eligibility/duplicate/withdrawal + ARRIVED/TESTED/PURCHASED/reward/chargeback evidence |
| I-05 PC authorization/audit | Amplifon IT 确认 Owner | RBAC and five-level organization contract available | HQ direct-child, store lock, forged-scope 403 and audit record |
| I-06 Reports/events | Amplifon IT 确认 Owner | event schema and report permission/retention approved | event acceptance/reject, on-demand report/export audit; no automatic push |
