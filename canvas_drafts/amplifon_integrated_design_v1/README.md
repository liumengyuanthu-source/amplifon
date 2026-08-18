# Amplifon 小程序三合一升级｜设计追踪无边画布

这是一个无依赖、可直接用 `file://` 打开的设计与开发交付工作台。它把 Persona、Journey、Scenario、Use Case、Canonical Screen、页面状态、Criteria、Kimi/ZIP 来源稿、视觉参考和 Development Delivery 放在同一套可追踪结构中。

## 本地打开

1. 在 Finder 中双击同目录的 `index.html`；或在浏览器地址栏打开：

   ```text
   file:///Users/christinaliu/Documents/Amplifon/canvas_drafts/amplifon_integrated_design_v1/index.html
   ```

2. 不需要启动 Web Server，也不需要安装 npm 包。页面不使用 CDN、`fetch()` 或远程接口。
3. 主画布可进入每个 Canonical Screen、Criteria 详情、Kimi 来源映射和视觉参考板。Phase 2 默认折叠，并标记为“不进入 Phase 1 验收”。

## 当前范围

2026-08-18 纠偏：录屏已证实“我的产品”“寻找门店”“听力测试”、个人中心小功能和“积分商城”属于现有能力，Clickable 交付必须保留；转介绍为全新前后端闭环。新的预约/排班/改期/取消与家庭协同不进入 Phase 1，相关服务诉求引导门店或 400。现有能力和完整 PC 后台已经升格进入 Canonical、Criteria 与开发交付层。

- 35 个 Canonical Screen：28 个 Phase 1/Conditional 页面入口，7 个 Phase 2 参考页。
- 18 个 Kimi 页面和 4 张医疗产品参考图均有 Adopt / Adapt / Reference / Reject 结论。
- 32 个来源均使用稳定本地路径；REC-0818 以本地证据摘要引用录屏，不发布原始 MOV。
- `traceability-data.js` 是页面关系和状态合同的唯一数据源；旧 `P01–P15` 仅作为 non-primary legacy alias。

### 第七泳道：Development Delivery

- `development-delivery.js` 在六层设计追溯后追加第七层开发交付，不复制页面事实。
- 交付节点覆盖 BRD、29页面/视图 Clickable HTML、Before/After 模块对照、34个 API、字段契约、测试/验证、ZIP+录屏来源、IT输入清单、等级 Persona、王阿姨完整链、埋点规则建议和 Integration Pending Gate。
- 每个节点都映射到 Canonical Screen，并通过本地相对路径打开 `outputs/amplifon-phase1-clickable-v1` 中的真实交付物。
- `PASS_PROTOTYPE` 与 `PENDING_INTEGRATION` 严格分离；CRM/SCRM/YS/微信/组织权限/积分/报表/Pilot 未接入前，不能把 SIT/UAT 标为通过。

关键新增交付：

- [IT 接口字段清单](../../outputs/amplifon-phase1-clickable-v1/IT_Interface_Field_Checklist.md)
- [等级 Persona 与王阿姨链路](../../outputs/amplifon-phase1-clickable-v1/Persona_and_WangAuntie_Journey.md)
- [埋点与规则建议](../../outputs/amplifon-phase1-clickable-v1/Analytics_and_Rulebook.md)
- [Clickable 交付入口](../../outputs/amplifon-phase1-clickable-v1/app/index.html)

### PC Dashboard 合同（PC-DASHBOARD-01）

- `PC-DASHBOARD-01` 是唯一的 Canonical PC Dashboard，提供 HQ/STORE 两种视图。本地 `allowedScopes` 会话输入决定可用视角（原型默认 `HQ,STORE`）；`STORE`-only 会话从登录范围起锁定当前门店，`select-hq`、重置、组织下钻和跨店入口均不能把它提升到 HQ/GLOBAL。
- HQ 只能按 `GLOBAL → REGION → AREA → CITY → STORE` 逐级下钻与返回，层级表每次只显示当前节点的直接子级；到达 `STORE-LEAF` 后无下一级和 drill action。看板保留 Kimi/PPT 模块，但不把原稿当作已确认的系统事实。
- 业务导航覆盖总览、推荐 / 绑定、积分 / 对账、会员 / 等级、大使迁移和经营报告。五个 KPI 标签为“本月发起邀请、绑定率、测听转化率、购机转化率、积分发放准确率（T+0/T+1）”，每项都展示值、定义、对比周期、来源和截至/状态；未知项均为“待确认”。漏斗逐节点展示值、转化率、当前层级和来源/证据；异常与迁移分类包括已到店未绑定、保护期预警、迁移未激活、积分对账差异及已映射、待激活、门店认领、异常清单。
- 报告中心只提供月度经营报告生成和 Excel 导出。精确 `1440×900` runtime gate 要求五个 KPI 保持同一行并完整进入首屏，次要状态证据位于 KPI 之后且默认折叠。
- 不提供定期推送或订阅推送；原先的 Phase 2 推送锁已移除，而非作为未来可启用能力保留。推送能力数组为空。
- 验收 Criteria 为 `Q-OPS-01`…`Q-OPS-08`。Owner、数据源/SoT、指标口径、API 和数据新鲜度均为`待确认`，运行态检查只验证页面合同和本地交互证据。

## 运行验证

在 Amplifon 项目目录执行：

```sh
node canvas_drafts/amplifon_integrated_design_v1/tests/run-all.mjs
```

总入口会依次执行全部静态 validator；任一 validator 失败都会以非零状态退出。无论 PASS 或 FAIL 都会刷新 `artifacts/validation-output.txt`，避免失败后继续看到旧的绿色证据；进程退出状态和文件末尾结论共同判定结果。输出包含页面、状态、Criteria 映射、来源、断链和 Phase 边界统计。

总入口也会运行 `validate-dashboard-contract.mjs` 与 `validate-dashboard-runtime.mjs`。前者检查语义导航、每个 KPI/漏斗证据字段、直子节点初始表、异常/迁移类别、报告动作、`Q-OPS-01`…`Q-OPS-08` 和禁止的推送文案；后者用真实 `file://` 页面负向验证 `STORE`-only `allowedScopes`、无跳级、每层直子节点、canonical state ID/六字段文案，以及精确 `1440×900` 五 KPI 首屏。受限 sandbox 中的 Chrome 环境失败应记录为 runtime FAIL，不能被静态 PASS 覆盖，可与已授权 Chrome 的独立运行证据并列审阅。

浏览器运行检查是独立证据，不会被静态 PASS 覆盖：

```sh
node canvas_drafts/amplifon_integrated_design_v1/tests/validate-page-runtime.mjs
node canvas_drafts/amplifon_integrated_design_v1/tests/validate-business-runtime.mjs
node canvas_drafts/amplifon_integrated_design_v1/tests/validate-canvas-runtime.mjs
```

`validate-canvas-runtime.mjs` 用真实 Chrome/CDP 操作 `index.html`，覆盖搜索、Phase/Persona/Journey/Use Case/Criteria 筛选、Phase 2 折叠与 reference gate、缩放/复位、pointer 拖拽、Criteria 侧栏、Canonical 页面 iframe、Kimi 来源稿 iframe和追踪完整性健康/告警状态。因为交付物按 `file://` 打开，测试实例使用 `--allow-file-access-from-files` 验证同一本地目录内的 iframe；该参数不会写入用户浏览器配置。

390×844 响应式截图和横向溢出 Gate 使用真实 Chrome DevTools device metrics，不依赖 `--window-size` 的桌面最小 viewport。每次 capture 会先把文档和设备容器复位到顶部；任一 C 端页面若不是“恰好 1 个可见会员码 + 1 个可见返回控件”即失败，元素缺失不能以“重叠为 0”通过：

```sh
node canvas_drafts/amplifon_integrated_design_v1/tests/capture-responsive-visuals.mjs
```

响应式 capture 在本机 Chrome/Chromium 不可用时明确 SKIP；其他 runtime verifier 找不到 Chrome、CDP 端口不可用或 DOM/iframe 超时会明确 `FAIL ... environment`，不应把环境失败解释为页面通过。

## 如何新增页面

1. 先在 `traceability-data.js` 新增唯一 `screenId`，并填写 Phase、来源、Persona、Journey、Scenario、Use Case、Criteria、状态、`htmlPath`、readiness 和 decision。
2. 在 `pages/` 创建独立 HTML；根 `<main>` 的 `id` 和 `data-*` 必须逐项匹配 Canonical Screen。
3. Phase 1/Conditional 页面必须使用 C 端 `page-shell.js` 或 PC 端 `ops-shell.js`；Phase 2 只能走 `phase2-shell.js` 和主画布 `reference-gate`。
4. 更新或新增对应 validator，再运行 `tests/run-all.mjs`。

## 如何新增状态

1. 在目标 Screen 的 `states` 中新增 `stateId`，并同时填写 `message / nextAction / sot / event / evidence / tracking`；事实不明确时写“待确认”，不能编造 CRM、SCRM、YS 或 API 行为。
2. 如果状态属于验收基线，同时更新该 Screen 的 `requiredStates` 和顶层 `stateBaselines`。
3. 在对应 HTML 中加入唯一的 `data-state-view="状态ID"` 视图，并确保错误、弱网、权限、人工兜底路径可理解。
4. 运行页面合同、状态合同和总验证。

## 如何新增 Criteria

1. 在 `traceability-data.js` 的 `criteria` 中新增唯一 `criterionId`、中文标题和 acceptance。
2. 把 Criteria ID 映射到适用 Screen 的 `criteria` 数组，不在页面或报告里维护第二套映射。
3. 检查画布筛选、Criteria 侧栏和页面根 `data-criteria` 一致。
4. 运行 `validate-traceability.mjs`、相关页面 validator 和 `run-all.mjs`。

## 假设与待确认

当前仍是 proposal / design-to-HTML 阶段。CRM/SCRM/YS 的系统 Owner、SoT、事件名、字段、接口、权限、审计、SLA、积分结算和退机规则均可能仍为“待确认”。页面中的行为演示只证明设计状态与交互意图，不证明外部系统已经完成写入。

Phase 1 不新增预约、家庭协同或完整核销承诺；Phase 2 页面只是概念参考。真实开发前必须用 Amplifon 与群脉确认的业务/数据合同替换所有“待确认”。

## 当前视觉 Gate

2026-08-17 的初次 Chrome CLI 截图暴露了卡片行、积分/KPI 栅格和 PC 工作台的不可收缩宽度。修复实际修改了 `design-system.css`、`page-shell.js`、`business-pages.css` 与 `ops-shell.js`：允许卡片子项收缩和长文换行，窄屏积分/KPI 单列，PC 工作台在 820/600px 下转为单列，并在移动 topbar 预留会员码安全区。首页、权益、好友绑定和 PC 运营看板随后用精确 390×844 CSS viewport 复测默认字号与 `.font-scale-125`：8/8 页面的 `clientWidth=390`、`scrollWidth=390`、越界元素为 0、主操作重叠为 0；6 个 C 端 capture 均有 1 个可见会员码和 1 个可见返回控件。详见 `verification-report.html`、`artifacts/visual-before-cli-390x844-*.png` 和 `artifacts/visual-390x844-*.png`。

2026-08-18 的 PC Dashboard gate 另以授权 headless Chrome 校准并读取页面自报 CSS viewport；只有 `innerWidth×innerHeight = 1440×900`、computed KPI grid 为 5 列、KPI 完整位于首屏且先于折叠状态证据才通过。该 gate 不以 CSS 源码标记替代实际布局。
