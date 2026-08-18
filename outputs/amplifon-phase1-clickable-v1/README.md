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

- `app/index.html`: 29-screen/视图 clickable delivery hub（19 个小程序页面、10 个 PC 页面/视图）。
- `BRD_Phase1.md`: scope, roles, requirements, business chains and Gates.
- `Frontend_Backend_Integration.md`: 34 operations, organization/permission, error, idempotency and audit contracts.
- `contracts/`: OpenAPI 3.1, 22 entities, 38 events, permissions and success fixtures.
- `IT_Interface_Field_Checklist.md`: 13 个业务域的接口、字段表、Owner/SoT、样例与验收证据清单。
- `Persona_and_WangAuntie_Journey.md`: 四级会员 Persona、微信昵称/会员实名分离及王阿姨完整业务链。
- `Analytics_and_Rulebook.md`: 埋点、漏斗统计口径与人工处置型 rule-based 建议。
- `Test_Cases.md`: prototype pass vs integration-pending cases.
- `Verification_Report.md`: current static/browser evidence and Gate status.
- `Before_After_Module_Comparison.md`: 录屏现状与 Phase 1 重构后的模块、入口和边界对比。
- `design-qa.md`: source-to-implementation visual QA.
- `implementation-captures/`: 历史核心页面截图；新增产品/门店详情、商城兑换与完整 PC 后台以最新浏览器 Gate 为准；`artifacts/` 含王阿姨奖励到账与埋点分析实测图。
- `source-manifest.json` / `source-captures/`: ZIP provenance and visual reference evidence.

## Validation

```sh
node tests/run-all.mjs
```

Expected result: nine static validators pass. Browser Gates additionally cover fixed mobile header/menu, vertical scroll, member-code return, invitation poster/reminder, hearing test, personal-center modules, Wang Auntie referral/points, product/store details, mall redemption, seven PC routes and 390/1440 geometry. This does not replace real CRM/SCRM/YS/WeChat/SIT/UAT/Pilot evidence.

## Scope boundary

Phase 1 retains “我的产品”, “寻找门店”, “听力测试”, the personal-center utilities and the existing points mall journey. Appointment, rescheduling, family collaboration and other out-of-scope requests are routed to a store or the 400 hotline instead of presenting a new appointment flow. Referral is the new end-to-end capability in this phase; PC analytics is an interactive rule-based demonstration pending real integration.
