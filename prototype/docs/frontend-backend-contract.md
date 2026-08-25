# Phase 1 前后端、事件与状态对接契约

## Boundary and naming

This document defines a **client-normalized contract**, not a production API envelope. Production host, route, authentication mechanism, field names, response wrapper, error-code vocabulary, source system and Owner are `PENDING_INTEGRATION` unless a row explicitly says `LOCAL_ONLY`. The client-normalized request/response examples below use snake_case only as integration candidates. Current local mocks retain their implemented camelCase names (for example `phoneLast4`, `memberId`, `leadId`, `orderId`, `pointsAmount`) and must be adapted rather than treated as production fields.

For every write, client policy requires an `Idempotency-Key`; whether a given production endpoint accepts it is IT-confirmed/TBD per row. A normalized client error has `{ code, message, field? }`, but a production error envelope is not asserted here.

## Operation contract

| Client operation / endpoint direction | Screen & selector | Normalized request example | Normalized response example | Local mock / state mapping | Auth / idempotency | Error map | Source-system status / owner |
|---|---|---|---|---|---|---|---|
| identity.verify · POST · production endpoint: TBD | R3 `[data-referral-verify]` | `{phone_last4:"8826",consent_ref:"TBD"}` | `{binding_status:"PENDING_VERIFICATION",member_id:"TBD"}` | `identity.verify({phoneLast4})`; returns `memberId` or `MEMBER_NOT_FOUND` | mock none; prod auth/consent TBD; Idempotency-Key TBD | local `MEMBER_NOT_FOUND`→联系门店; prod codes TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| member.context · GET · production endpoint: TBD | home/me `[data-display-salutation]` | `{}` | `{member_id:"TBD",wechat_nickname:"TBD",tier_label:"TBD"}` | `AmplifonDemoStore.getDisplayIdentity()` | mock none; prod token/RBAC TBD; Idempotency-Key N/A | local private gate; prod 401/403 TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| member.code.read · GET · production endpoint: TBD | `screens/code.html` | `{}` | `{member_code_status:"TBD",expires_at:"TBD"}` | prototype-only visual state | mock none; prod token TBD; Idempotency-Key N/A | local unavailable copy; prod expired/error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| member.code.refresh · POST · production endpoint: TBD | `screens/code.html` | `{member_id:"TBD"}` | `{member_code_status:"TBD",expires_at:"TBD"}` | prototype-only visual state | mock none; prod token TBD; Idempotency-Key TBD | local unavailable copy; prod codes TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| retained.service.read · GET · production endpoint: TBD | service/hearing/products | `{resource_id:"TBD"}` | `{summary:"TBD",as_of:"TBD"}` | page-local demo state | mock none; prod member scope TBD; Idempotency-Key N/A | local contact-store fallback; prod empty/error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| stores.read · GET · production endpoint: TBD | stores `[data-store-action]` | `{city_code:"TBD",query:"TBD"}` | `{stores:[{store_id:"TBD"}]}` | static cards and `data-store-id` | mock none; prod public/member policy TBD; Idempotency-Key N/A | local no-store feedback; prod empty/error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| store.intent · POST · production endpoint: TBD | stores `[data-store-action]` | `{store_id:"TBD",intent_type:"TBD"}` | `{intent_id:"TBD",store_id:"TBD"}` | `store.intent({storeId})`→camelCase `intentId` | mock none; prod auth TBD; Idempotency-Key TBD | local route missing only; prod permission/error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| points.ledger.read · GET · production endpoint: TBD | points `[data-points-ledger]` | `{cursor:"TBD"}` | `{available_balance:"TBD",transactions:[]}` | `points.availableBalance`, `transactions[]` | mock none; prod member auth TBD; Idempotency-Key N/A | local private gate; prod stale/error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| mall.catalog.read · GET · production endpoint: TBD | mall/product `[data-sku]` | `{sku_id:"TBD"}` | `{sku_id:"TBD",stock_status:"TBD",points_price:"TBD"}` | `mall.catalog` | mock none; prod catalog policy TBD; Idempotency-Key N/A | local SKU unavailable; prod inventory/price TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| address.read-upsert · GET / POST · production endpoint: TBD | address/confirm `[data-address-recipient]` | `{address_id:"TBD"}` | `{address_id:"TBD",phone_masked:"TBD"}` | `mall.addresses`, `mall.addressId` | mock none; prod member auth TBD; Idempotency-Key POST TBD | local member gate; prod validation/error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| redemption.create · POST · production endpoint: TBD | confirm `[data-confirm]` | `{sku_id:"TBD",qty:1,address_id:"TBD"}` | `{order_id:"TBD",redemption_status:"TBD"}` | `redeemPoints()`; `createRedemption` mock returns camelCase `orderId`,`pointsAmount` | mock member gate; prod auth TBD; Idempotency-Key required by client | local `INSUFFICIENT_POINTS`; prod stock/ledger codes TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| referral.invitation-share · POST · production endpoint: TBD | R1/R2 `[data-action="share"]` | `{referral_id:"TBD",share_channel:"WECHAT_FRIEND"}` | `{share_event_id:"TBD",referral_stage:"SHARED"}` | `recordShare()` stores `shareEvents[]` | mock none; prod inviter auth TBD; Idempotency-Key TBD | local channel validation; prod delivery/expired TBD | PENDING_INTEGRATION / Amplifon IT + 群脉确认 Owner |
| referral.eligibility-bind · POST · production endpoint: TBD | R3 `[data-referral-verify]` | `{referral_id:"TBD",invitee_identity:"TBD"}` | `{invitee_lead_id:"TBD",binding_status:"BOUND"}` | `referral.bind()` returns camelCase `leadId`; local state progresses | mock none; prod consent/auth TBD; Idempotency-Key required by client | local `MEMBER_NOT_FOUND`; prod duplicate/protection TBD | PENDING_INTEGRATION / Amplifon IT + 群脉确认 Owner |
| referral.progress-reward · GET / POST · production endpoint: TBD | R4 `[data-referral-progress]` | `{referral_id:"TBD",source_event_id:"TBD"}` | `{referral_stage:"TBD",reward_status:"TBD"}` | `advanceReferral()` and `issueReferralReward()` local only | mock none; prod role/source auth TBD; Idempotency-Key event TBD | local out-of-order; prod source/rule/chargeback TBD | PENDING_INTEGRATION / Amplifon IT + 群脉确认 Owner |
| we-analysis.event · wx.reportEvent / production endpoint: TBD | referral/points screens and PC We分析 mapping | `{event_name:"TBD",screen_id:"TBD",occurred_at:"TBD",share_channel:"TBD"}` | We分析 event result/export shape TBD | `AmplifonAnalytics.track()`→DemoStore/localStorage is local evidence only | LOCAL_ONLY no network; We分析 event config/auth TBD; Idempotency-Key N/A | local no transport; platform reject/schema/export TBD | LOCAL_ONLY / PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| scrm.reward-member.read · GET · production endpoint: TBD | rewards/member filters and summaries | `{scope_node_ids:[],period:"TBD",member_tiers:[],status:[]}` | `{summary:{},records:[],level_updates:[]}` | local reward/member demo views | prod role/scope TBD; Idempotency-Key N/A | local demo labels; prod 403/empty/stale TBD | PENDING_INTEGRATION / 群脉 + Amplifon IT 确认 Owner |
| report.generate-download · POST / GET · production endpoint: TBD | report center | `{scope_node_ids:[],period:{},activity_ids:[],metric_codes:[]}` | `{report_id:"TBD",status:"TBD",download_url:"TBD"}` | local feedback only | prod role/scope; Idempotency-Key required for generate | local no file; prod 403/expired/generation error TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| organization.context-kpi · GET · production endpoint: TBD | HQ `[data-dashboard-scope-tab]`, Store scope | `{scope_node_id:"TBD",period:"TBD"}` | `{hierarchy_level:"TBD",permitted_scope_nodes:[],referral_count:"TBD",appointment_count:"TBD",arrival_count:"TBD",hearing_test_count:"TBD",purchase_count:"TBD"}` | `ops-runtime.js` local fixture | mock none; prod role/RBAC TBD; Idempotency-Key N/A | local permitted-scope guard; prod 403 TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |
| pc.action-audit-report · POST / GET · production endpoint: TBD | PC actions/report module | `{scope_node_id:"TBD",reason:"TBD"}` | `{request_id:"TBD",audit_id:"TBD"}` | visual demo only | mock none; prod role/scope TBD; Idempotency-Key required by client | local modal only; prod audit/export codes TBD | PENDING_INTEGRATION / Amplifon IT 确认 Owner |

## Referral appointment-entry local route handoff (not a production API)

| Local route / direction | Required local context | Local behavior | Production interface / auth status | Boundary |
|---|---|---|---|---|
| R3 `BOUND` → `stores.html?flow=referral&invitee=LEAD-DEMO-001` | local camelCase `referralId=REF-DEMO-001`, `inviteeLeadId=LEAD-DEMO-001`, `identityMode=INVITEE`, `bindingStatus=BOUND`, `source=referral`; production candidates `referral_id`, `invitee_lead_id`, `identity_mode`, `binding_status` | render referral-context store list and record `store_list_view` | PENDING_INTEGRATION / existing production route and auth TBD | local navigation only; no appointment API |
| selected store → `appointment.html?flow=referral&store=STORE-XUHUI-001` | preceding local context plus `storeId=STORE-XUHUI-001`; production candidate `store_id` | persist only existing local referral/store context, record `store_selected`, then render page and record `appointment_page_view` | PENDING_INTEGRATION / production appointment endpoint, auth, field names and source system TBD | no appointment entity, ID, state, write field or API |

Appointment display fields (store/name/masked phone/date/time/staff) are existing-flow display-only fields. Their production interface and field evidence are **INTEGRATION REQUIRED**; the local prototype neither infers availability nor writes a value. Appointment submit/sync is **OUT OF SCOPE**.

## State/event mapping

| UI action | Local state/event evidence | Integration truth required |
|---|---|---|
| `?identity=guest/member/invitee` | `setIdentity()` and DOM private-module gate | token-to-member mapping, consent and account switching |
| R2 share | CREATED→SHARED; `shareEvents[]` and `share_click` | share intent may be recorded; delivery must not be inferred from a click |
| R3 verify/bind | VIEWED→AUTHORIZED→BOUND; local `LEAD-DEMO-001` | eligibility, duplicate/protection, consent and real lead ID |
| R3 BOUND → stores → appointment entry | preserves `referral_id`, `invitee_lead_id`, `store_id`, `source=referral`, `identity_mode=INVITEE`; local page arrival only | production route/auth and existing appointment display fields require IT evidence; no appointment write contract |
| R4 progress | `BOUND` renders the sole current record “已绑定 / 待测听”; two UI-only history-demo cards are explicitly labelled and excluded from DemoStore, API payloads, PC metrics and reward ledger | CRM/store/群脉 fact event, history-list endpoint, rule/ledger/chargeback for production stages; all real values TBD |
| redemption | local order and balance update | atomic inventory, points, address and order transaction |
| HQ/store scope | direct-child local drilldown; store lock | backend RBAC, scope and audited query |

## Referral appointment-entry event handoff

`Local evidence` names the actual emitted DemoStore payload with camelCase (`referralId`, `inviteeLeadId`, `storeId`, `identityMode`, `bindingStatus`). `Trigger / required fields` names only production snake_case integration candidates; event endpoint, authentication, transport, source system and schema remain `PENDING_INTEGRATION`.

| Event name | Trigger / required fields | Local evidence | Production status / owner | Boundary |
|---|---|---|---|---|
| `store_list_view` | referral store list renders; `referral_id`, `invitee_lead_id`, `store_id`, `source=referral`, `identity_mode`, `binding_status=BOUND` | `AmplifonAnalytics.track()` → DemoStore local camelCase payload `{source,referralId,inviteeLeadId,storeId,identityMode,bindingStatus}` | PENDING_INTEGRATION / Amplifon IT 确认 Owner | event schema/auth/transport TBD; no availability claim |
| `store_selected` | referral-context store selection; `referral_id`, `invitee_lead_id`, `store_id`, `source=referral`, `identity_mode`, `binding_status=BOUND` | DemoStore local camelCase payload `{source,referralId,inviteeLeadId,storeId,identityMode,bindingStatus}` | PENDING_INTEGRATION / Amplifon IT 确认 Owner | selection is not an appointment write |
| `appointment_page_view` | appointment entry renders; `referral_id`, `invitee_lead_id`, `store_id`, `source=referral`, `identity_mode`, `binding_status=BOUND` | DemoStore local camelCase payload `{source,referralId,inviteeLeadId,storeId,identityMode,bindingStatus}` | PENDING_INTEGRATION / Amplifon IT 确认 Owner | no appointment submit/confirmed/synced event is defined |

The canonical runtime hierarchy is `HQ → REGION → CITY → STORE`, presented as 总部 → 大区 → 城市 → 门店 and sourced from `shared/organization-hierarchy.js`. The client renders only organization nodes returned as permitted scope options and switches them through the right-side scope tabs; a STORE scope is locked. The canonical Xuhui node/store identifier is `STORE-XUHUI-001` across mobile intent, member home store, referral scope and PC authorization; persisted legacy `STORE-XH-001` is accepted only through the documented local migration crosswalk. Actual production authorization behavior remains PENDING_INTEGRATION.

## Mandatory integration gates

| Gate | Owner | Entry criteria | Evidence to close |
|---|---|---|---|
| I-01 Identity/privacy | Amplifon IT 确认 Owner | test account, consent and token model | masked request/response, revoke/switch/403, correlation evidence |
| I-02 Existing retained domains | Amplifon IT 确认 Owner | product/store/hearing/points map | example/empty/error responses matched to screens |
| I-03 Redemption atomicity | Amplifon IT 确认 Owner | ledger, stock, address, order and idempotency design | same key → one order/one deduction and insufficient evidence |
| I-04 Referral facts | Amplifon IT + 群脉确认 Owner | IDs, consent, protection, rules and source events | duplicate/withdraw/stage/reward/chargeback evidence |
| I-05 PC authorization/audit | Amplifon IT 确认 Owner | RBAC/four-level organization contract | direct-child/store lock/forged-scope 403/audit |
| I-06 We分析 / Reports | Amplifon IT 确认 Owner | We分析 event schema/export path and report retention | event acceptance/reject, We分析 export/API decision, on-demand Excel audit; no push |
