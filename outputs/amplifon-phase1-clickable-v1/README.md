# Amplifon Phase 1 Clickable Development Handoff

## Open

Recommended local preview:

```sh
cd "/Users/christinaliu/Documents/Amplifon/outputs/amplifon-phase1-clickable-v1"
python3 -m http.server 4175 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4175/app/index.html`.

The pages have no CDN or production API dependency. `app/shared/mock-api.js` provides deterministic success, empty, error and permission-denied states.

## Deliverables

- `app/index.html`: 21-screen/视图 clickable delivery hub（16 个小程序页面、5 个 PC 页面/视图）。
- `BRD_Phase1.md`: scope, roles, requirements, business chains and Gates.
- `Frontend_Backend_Integration.md`: 23 operations, organization/permission, error, idempotency and audit contracts.
- `contracts/`: OpenAPI 3.1, 22 entities, 27 events, permissions and success fixtures.
- `IT_Interface_Field_Checklist.md`: 13 个业务域的接口、字段表、Owner/SoT、样例与验收证据清单。
- `Persona_and_WangAuntie_Journey.md`: 四级会员 Persona、微信昵称/会员实名分离及王阿姨完整业务链。
- `Analytics_and_Rulebook.md`: 埋点、漏斗统计口径与人工处置型 rule-based 建议。
- `Test_Cases.md`: prototype pass vs integration-pending cases.
- `Verification_Report.md`: current static/browser evidence and Gate status.
- `design-qa.md`: source-to-implementation visual QA.
- `implementation-captures/`: 10 ZIP-derived core mobile, 4 core PC and delivery-hub images；`artifacts/` 另含王阿姨奖励到账与埋点分析实测图。
- `source-manifest.json` / `source-captures/`: ZIP provenance and visual reference evidence.

## Validation

```sh
node tests/run-all.mjs
```

Expected result: eight validators pass. This proves local source mapping, contracts, click wiring, corrected Phase 1 scope, Wang Auntie referral/points simulation, hierarchy, IT checklist and package completeness. It does not replace real CRM/SCRM/YS/WeChat/SIT/UAT/Pilot evidence.

## Scope boundary

Phase 1 retains the existing appointment entry, “我的产品”, “寻找门店” and existing points mall journey. It does not build a new appointment/rescheduling flow, family collaboration, new entitlement-redemption back end, or recurring/subscription/automatic report push. Referral is the new end-to-end capability in this phase; PC analytics is an interactive rule-based demonstration pending real integration.
