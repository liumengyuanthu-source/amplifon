# 安湃声小程序与运营后台：无边画布 V2 完成蓝图（已废止）

> **历史版本，请勿用于实施。** 该版本曾误把门店预约、家庭协同和商城后台重建纳入 V2。2026-08-18 用户依据现有小程序录屏和 `Amplifon 小程序UXUI升级_报价与实施方案_0818V2.2.xlsx` 重新确认范围后，本文件已由 `AMPLIFON_PHASE1_SCOPE_BASELINE_0818.md` 取代。

版本：Draft V0.1  
日期：2026-08-18  
状态：规划基线，待业务确认后进入画布和 HTML 实施  
目标：把现有“静态页面展示”升级为角色驱动、数据一致、端到端可点击、可部署到 GitHub Pages 的业务模拟系统。

## 1. 唯一事实源与证据等级

| 等级 | 用途 | 当前依据 | 处理原则 |
|---|---|---|---|
| S1 | 视觉与组件 | `安湃声小程序_UI设计原型_HTML全套.zip` | 页面视觉严格沿用，不另做一套视觉语言 |
| S2 | 业务旅程与边界 | 本无边画布 Persona/Journey/Scenario/Use Case、用户最新确认 | 新确认优先于旧 Phase 决策；变更必须记录 |
| S3 | 当前业务规则 | Amplifon 正式规则、现行小程序、CRM/SCRM/YS 证据 | 不用演示数值冒充生产事实 |
| S4 | 方案假设 | Demo fixtures、Mock API、待确认字段 | 页面必须标识“模拟数据/待确认” |

已确认的证据：

- ZIP 已包含首页、服务、权益、会员码、积分明细、转介绍、我的、预约 `b1-b4`、家庭协同参考页和总部/门店看板视觉。
- 现有无边画布包含 5 Persona、8 Journey、4 Scenario、6 Use Case、20 个 Canonical Screen。
- 用户最新要求把“我的产品”“门店预约”“积分商城”和完整 PC 后台纳入可点击演示。
- 会员升级方案明确要求积分中心引导商城，但同时把“现行积分 SOP、OA 审批样例、积分商城规则页”列为 Amplifon 待提供项。

因此：预约可以依据 ZIP 进入 V2 主链；商城可以先完成流程、状态、契约和后台框架，但商品、积分兑换价值、库存和履约规则在获得当前商城证据前保持待确认。

## 2. V2 完成定义

V2 不是“每个页面能打开”，而是满足以下全部条件：

1. 每条 Journey、Scenario、Use Case 都能反查到角色、页面、状态、数据实体、事件和测试。
2. 每个有效 CTA 都会导航、改变业务状态或打开明确说明；不存在装饰性按钮。
3. 同一实体在不同页面保持一致。例如用户预约成功后，用户端预约列表、门店预约台、总部统计和审计记录同步变化。
4. 角色切换后权限和数据范围真实变化；隐藏 UI 不能代替后端权限模型。
5. Mobile 在 390×844 和字体 125% 下可用；PC 在 1440×900 下完成主要任务。
6. GitHub Pages 使用相对路径和静态 Mock Store，不依赖本地服务器即可用手机访问。
7. 生产接口未接入的功能明确标记 `MOCK_READY / INTEGRATION_PENDING`，不得伪报为真实完成。

## 3. 现有画布差距

### 3.1 旧决策需修订

| 旧决策 | 当前问题 | V2 处理 |
|---|---|---|
| D01：首页不以预约为主任务 | 服务页有预约主入口，但当前交付将其拦截 | 首页保留服务状态主任务；服务页预约进入真实演示链 |
| D04：预约、家庭协同、完整兑换均为 Phase 2 | 与“门店预约、积分商城必须可用”的最新要求冲突 | 预约和商城进入 V2 Demo 主链；家庭协同仍为 Conditional，待单独确认 |
| PC 仅 3 个主要页面 | 菜单展示 7 个模块，多数不可进入 | 所有主菜单必须有列表/详情/动作/状态页面 |

### 3.2 缺失业务域

- 产品所有权、保修、保养与服务记录。
- 预约创建、查询、改期、取消、到店和爽约。
- 商城浏览、商品详情、兑换、兑换订单和履约。
- 门店预约排班、商城订单、库存、会员全景。
- PC 端规则配置、报告、迁移、积分对账的完整业务链。

## 4. 角色与模拟数据档案

### 4.1 角色

| Role ID | 模拟身份 | 入口 | 可见范围 | 核心任务 |
|---|---|---|---|---|
| MEMBER | 王阿姨，现有金卡会员/推荐人 | 小程序 | 本人及明确授权数据 | 产品、服务、预约、权益、积分、商城、推荐 |
| REFERRED_GUEST | 李叔叔，被介绍新客 | 邀请落地页 | 当前邀请和本人授权数据 | 了解权益、校核、绑定、预约到店 |
| STORE_FITTER | 陈老师，门店验配师 | PC 门店端 | 当前门店分配的客户和任务 | 接待、补绑、服务记录、预约履约 |
| STORE_MANAGER | 门店经理 | PC 门店端 | 当前门店全量运营数据 | 排班、审核、异常、兑换履约、门店指标 |
| HQ_OPS | 周经理，总部运营 | PC 总部端 | 已授权组织树 | 下钻、规则、对账、迁移、报告 |
| IT_AUDITOR | Jason，IT/审计 | PC 只读端 | 已授权系统证据 | API、权限、审计、数据新鲜度、错误证据 |

### 4.2 Demo 档案

所有值均为演示数据，不代表 Amplifon 生产事实。

| Profile ID | 关键关系 | 用途 |
|---|---|---|
| DP-NORMAL-01 | 王阿姨 → 徐汇门店 → 1 台助听器 → 金卡 → 可用积分账户 → 1 条有效推荐 | 正常主链 |
| DP-REFERRAL-01 | 王阿姨邀请李叔叔 → 已授权 → 待测听 → 可继续到店 | 推荐与预约衔接 |
| DP-APPOINTMENT-01 | 徐汇门店 → 清洁保养服务 → 可选时段 → 未被占用 | 正常预约 |
| DP-MALL-01 | 王阿姨 → 可用积分 → 商品 → 库存 → 待兑换订单 | 商城正常链；商品与规则待当前商城证据替换 |
| DP-EXCEPTION-01 | 重复绑定、保护期冲突、积分对账差异、库存不足、时段冲突 | 异常链 |
| DP-PERMISSION-01 | 门店员工、门店经理、总部、IT 的不同权限 | 越权和只读验证 |
| DP-STALE-01 | CRM/SCRM/积分或组织数据延迟 | 数据新鲜度、重试和人工兜底 |

### 4.3 核心实体

`Member`、`Lead`、`StaffUser`、`Role`、`Organization`、`Store`、`Product`、`ProductOwnership`、`Warranty`、`ServiceRecord`、`Appointment`、`TimeSlot`、`Visit`、`TierAccount`、`PointsAccount`、`PointsTransaction`、`MallProduct`、`Inventory`、`RedemptionOrder`、`Referral`、`Binding`、`Reward`、`ExceptionCase`、`RuleVersion`、`ReportJob`、`AuditLog`。

### 4.4 数据运行方式

- `seed.json`：初始演示档案。
- `demo-store.js`：统一内存/LocalStorage 状态。
- `mock-api.js`：模拟异步、延迟、错误、冲突和权限。
- `role-switcher`：只在演示模式出现，可切换角色、场景和数据状态。
- `Reset Demo`：一键恢复种子数据，保证演示可复现。
- 每个写操作生成 `requestId`、`actorId`、`timestamp` 和 `AuditLog`。

## 5. Journey、Scenario 与 Use Case 扩展

### 5.1 保留的 Journey

J01 推荐触达；J02 权益理解；J03 身份校核与绑定；J04 到店测听；J05 购机/退机与结算；J06 会员积分与权益；J07 售后服务与提醒；J08 再推荐循环。

### 5.2 新增 Journey

| ID | Journey | 成功标准 |
|---|---|---|
| J09 | 产品与服务生命周期 | 用户看懂已购产品、保修、保养周期和服务记录，并能进入下一服务动作 |
| J10 | 门店预约与履约 | 用户完成选择服务/门店/时间，门店收到预约并能更新履约状态 |
| J11 | 积分商城与兑换履约 | 用户理解积分余额与兑换影响，完成兑换并查询履约状态 |
| J12 | 运营配置与审计 | 总部完成规则/报告/对账操作，所有敏感动作可回查 |

### 5.3 新增 Scenario

| ID | Scenario | 主要角色 | 结束状态 |
|---|---|---|---|
| SCN-05 | 王阿姨查看产品并预约保养 | MEMBER、STORE_FITTER | 预约已创建，产品与预约关系可追踪 |
| SCN-06 | 王阿姨使用积分兑换商品 | MEMBER、STORE_MANAGER | 兑换订单已创建或显示明确失败原因 |
| SCN-07 | 门店处理预约到店/改期/爽约 | STORE_FITTER、STORE_MANAGER | 预约状态和服务记录一致 |
| SCN-08 | 门店完成商城兑换履约 | STORE_MANAGER、MEMBER | 订单、库存、积分流水一致 |
| SCN-09 | 总部配置规则并查看版本证据 | HQ_OPS、IT_AUDITOR | 规则版本、审批和审计完整 |
| SCN-10 | 系统延迟或部分失败 | 全角色 | 不显示伪成功，可重试或人工兜底 |

### 5.4 新增 Use Case

| ID | Use Case | 验收结果 |
|---|---|---|
| UC-07 | 查看我的产品 | 产品、保修、服务周期和历史可理解 |
| UC-08 | 创建预约 | 时间冲突、无时段、未授权与成功均可解释 |
| UC-09 | 查询/改期/取消预约 | 预约状态变化可追溯 |
| UC-10 | 门店履约预约 | 到店、完成、爽约和服务记录一致 |
| UC-11 | 浏览与兑换商城商品 | 积分、库存、确认和结果完整 |
| UC-12 | 管理兑换订单 | 履约、取消、退款/冲正边界可追溯 |
| UC-13 | 查询会员全景 | 会员、产品、预约、积分、权益、推荐关联一致 |
| UC-14 | 配置与发布规则 | 草稿、校验、审批、发布和版本证据完整 |
| UC-15 | 生成与导出月报 | 按需生成，权限、状态和有效期可验证；无定期推送 |

## 6. 移动端页面清单

### 6.1 主导航与服务

| Screen ID | 页面 | 来源/处理 | 主链 |
|---|---|---|---|
| MP-HOME-01 | 首页 | ZIP Adapt | 服务、预约、推荐、积分/商城摘要 |
| MP-SERVICE-01 | 服务首页 | ZIP Adapt | 产品、听力档案、预约、联系验配师 |
| MP-HEARING-01 | 听力档案 | 新增，沿用 ZIP 视觉系统 | 档案摘要、历史测听、重新测听预约 |
| MP-CONTACT-01 | 门店/验配师联系 | 新增 | 电话、地址、营业时间、导航说明 |

### 6.2 我的产品

| Screen ID | 页面 | 关键状态/动作 |
|---|---|---|
| MP-PRODUCT-01 | 我的产品列表 | 有产品、无产品、数据延迟、错误 |
| MP-PRODUCT-02 | 产品详情 | 型号、购买/保修、左右耳、状态；字段待接口确认 |
| MP-PRODUCT-03 | 保养与服务周期 | 下次保养、联系门店、发起预约 |
| MP-PRODUCT-04 | 服务/维修记录 | 记录列表、详情、空状态 |

### 6.3 门店预约

ZIP 的 `b1-b4` 作为视觉基础，补齐管理闭环。

| Screen ID | 页面 | 关键状态/动作 |
|---|---|---|
| MP-APPT-01 | 选择预约人 | 本人；家人需有效授权，否则进入说明 |
| MP-APPT-02 | 选择服务 | 清洁保养、听力评估、配件更换、咨询；服务目录待确认 |
| MP-APPT-03 | 选择门店与时间 | 默认门店、更换门店、日期、时段、无时段、时段冲突 |
| MP-APPT-04 | 确认预约 | 摘要、同意说明、提交中、重复提交 |
| MP-APPT-05 | 预约成功 | 查看预约、联系门店；不默认承诺订阅消息 |
| MP-APPT-06 | 我的预约 | 待到店、已完成、已取消、爽约 |
| MP-APPT-07 | 预约详情 | 门店、时间、服务、预约人、状态时间线 |
| MP-APPT-08 | 改期/取消 | 可操作窗口、原因、冲突、成功、失败 |

### 6.4 会员、积分与商城

| Screen ID | 页面 | 关键状态/动作 |
|---|---|---|
| MP-BENEFITS-01 | 权益中心 | 等级、权益、积分、商城入口 |
| MP-MEMBER-CODE-01 | 会员码 | 展示、刷新、过期、错误 |
| MP-POINTS-01 | 积分中心 | 定级积分与可用积分分离，进入积分明细和商城 |
| MP-POINTS-02 | 积分流水 | 获取、消耗、冻结、到期、冲正 |
| MP-MALL-01 | 积分商城首页 | 当前商城 Adapt；分类、搜索、积分余额 |
| MP-MALL-02 | 商品详情 | 商品说明、兑换积分、规格、库存、规则 |
| MP-MALL-03 | 兑换确认 | 数量、领取/配送方式、积分影响、确认 |
| MP-MALL-04 | 兑换结果 | 成功、积分不足、库存不足、并发冲突、错误 |
| MP-MALL-05 | 兑换订单 | 待履约、已完成、已取消/冲正 |
| MP-MALL-06 | 兑换订单详情 | 状态时间线、门店/配送信息、售后说明 |

说明：在获得当前商城参考前，MP-MALL-01～06 只冻结信息架构和契约，不冻结视觉细节、商品数据或兑换规则。

### 6.5 转介绍

保留 MP-REFERRAL-01～04，并补齐：规则详情、授权拒绝、已有会员、保护期、重复绑定、邀请过期、奖励延迟、退机扣回和人工核对。

### 6.6 我的

| Screen ID | 页面 | 处理 |
|---|---|---|
| MP-MY-01 | 我的首页 | 保留 ZIP 结构，所有入口必须有去向 |
| MP-PROFILE-01 | 个人资料与隐私 | 展示、授权、退出/撤回说明 |
| MP-ORDER-01 | 我的订单入口 | 区分商城兑换订单与外部业务订单 |
| MP-HELP-01 | 使用帮助 | 常见问题、联系门店、错误反馈 |
| MP-FAMILY-01～03 | 家庭协同参考 | Conditional；除非单独确认，不进入 Phase 1 完成承诺 |

## 7. PC 后台完整页面清单

### 7.1 数据看板

- PC-DASHBOARD-HQ：总部全国视角。
- PC-DASHBOARD-STORE：门店锁定视角。
- PC-DASHBOARD-DRILL：全国 → 大区 → 区域 → 城市 → 门店逐级下钻。
- PC-METRIC-DETAIL：指标口径、趋势、来源、更新时间和异常说明。

### 7.2 邀请与绑定管理

- PC-REFERRAL-LIST：邀请/绑定列表、筛选、状态。
- PC-REFERRAL-DETAIL：推荐关系、节点、奖励、审计。
- PC-BINDING-REVIEW：补绑、重复风险、保护期人工核对。

### 7.3 积分与奖励对账

- PC-POINTS-RECON：系统账、业务事件和差异列表。
- PC-POINTS-DETAIL：流水、事件证据、规则版本。
- PC-POINTS-ACTION：确认、驳回、重试、冲正申请；按权限显示。

### 7.4 会员与等级

- PC-MEMBER-LIST：搜索、组织范围、等级、状态。
- PC-MEMBER-360：资料、产品、服务、预约、权益、积分、推荐全景。
- PC-TIER-HISTORY：等级变化、计算周期、规则版本。

### 7.5 产品与服务

- PC-PRODUCT-OWNERSHIP：会员产品和保修信息，只读/来源标识。
- PC-SERVICE-RECORD：保养、维修、测听记录和关联预约。

若这些能力已由 CRM/YS 承担，V2 页面必须明确“只读聚合/跳转外部系统/本项目新增”之一，不重复建设。

### 7.6 预约与门店排班

- PC-APPT-CALENDAR：今日/周预约、服务类型、状态。
- PC-APPT-DETAIL：会员、产品、服务、门店、时间线。
- PC-APPT-ACTION：确认、改期、取消、到店、完成、爽约。
- PC-SLOT-CAPACITY：服务时长、人员、门店时段和容量；规则待确认。

### 7.7 商城与兑换履约

- PC-MALL-CATALOG：商品、状态、所需积分、规则版本。
- PC-MALL-PRODUCT：商品详情/编辑；权限和发布流程待确认。
- PC-MALL-INVENTORY：门店/总仓库存和不可用原因。
- PC-MALL-ORDER-LIST：兑换订单、履约状态、异常。
- PC-MALL-ORDER-DETAIL：积分扣减、库存、领取/配送、审计。

### 7.8 大使迁移

- PC-AMBASSADOR-BATCH：批次、完成率、异常率。
- PC-AMBASSADOR-DETAIL：单人映射、权益生效、异常处理。

### 7.9 异常中心

- PC-EXCEPTION-LIST：按类型、组织、Owner、SLA 筛选。
- PC-EXCEPTION-DETAIL：证据、原因码、操作、审计。

### 7.10 报告中心

- PC-REPORT-LIST：月报任务和历史。
- PC-REPORT-CREATE：按需生成月报。
- PC-REPORT-DETAIL：状态、口径版本、下载和有效期。
- 明确禁止定期、订阅或自动报告推送。

### 7.11 规则与权限

- PC-RULE-LIST：推荐、积分、等级、权益、商城、预约规则。
- PC-RULE-DETAIL：草稿、校验、影响范围、版本对比。
- PC-RULE-PUBLISH：审批/发布模拟，生产流程待确认。
- PC-ROLE-PERMISSION：角色与组织范围只读证据。
- PC-AUDIT-LOG：操作者、动作、对象、结果、时间、requestId。

## 8. 主链定义

### CHAIN-A 产品到预约

服务 → 我的产品 → 产品详情 → 保养周期 → 立即预约 → 选择服务/门店/时间 → 确认 → 成功 → 我的预约 → 门店预约台 → 到店完成 → 服务记录更新。

### CHAIN-B 积分到商城

权益/积分中心 → 积分商城 → 商品详情 → 兑换确认 → 积分与库存校核 → 兑换结果 → 我的兑换订单 → 门店/后台履约 → 积分流水与订单状态一致。

### CHAIN-C 转介绍到奖励

发起邀请 → 分享/邀请码 → 新客落地 → 授权校核 → 绑定 → 预约/到店 → 测听/购机节点 → 奖励入账或异常 → 积分中心/商城使用。

### CHAIN-D 总部运营

总部看板 → 逐级下钻 → 会员/预约/转介绍/商城/异常列表 → 详情与动作 → 审计 → 按需月报。

### CHAIN-E 门店运营

门店看板 → 今日预约/待办 → 会员全景 → 到店/服务/补绑/兑换履约 → 异常 → 审计。

## 9. 页面状态基线

每个数据页至少覆盖：`loading`、`success`、`empty`、`error`、`stale-data`、`permission-denied`（适用时）。

每个写操作至少覆盖：

- `idle`
- `validating`
- `submitting`
- `success`
- `business-conflict`
- `duplicate/idempotent-replay`
- `permission-denied`
- `system-error`
- `manual-fallback`

预约特有：`slot-unavailable`、`cancel-window-closed`、`no-capacity`。  
商城特有：`insufficient-points`、`out-of-stock`、`inventory-conflict`、`redemption-reversed`。  
转介绍特有：`existing-member`、`protection-period`、`duplicate-binding`、`reward-delayed`、`clawback`。

## 10. 画布 V2 结构

无边画布重排为七条泳道：

1. 决策与证据：范围变更、来源、已确认/假设/待确认。
2. Persona 与权限：角色、组织范围、失败兜底。
3. Demo 数据档案：实体、关系、状态预设。
4. Journey 与 Scenario：端到端任务和异常分支。
5. Use Case 与 Screen：Canonical 页面、状态、CTA。
6. 系统与契约：SoT、API、事件、幂等、权限、审计。
7. 开发交付：Test Case、Gate、验证证据、GitHub Pages 发布。

每张 Screen 卡必须展示：Role、Journey、Scenario、Use Case、Phase、Source、State、SoT、Event、API、Test、Readiness。

## 11. 实施路线与 Gate

| Gate | 工作 | 通过条件 |
|---|---|---|
| G0 Scope Reset | 修订 D01/D04，冻结预约/商城/家庭边界 | 新旧决策无冲突，所有新增域有 Owner/状态 |
| G1 Canvas Coverage | 更新 Persona/Journey/Scenario/Use Case/Screen | 100% 可追溯，无孤立 Screen/Use Case |
| G2 Data Story | 建立角色、seed、实体关系、权限矩阵 | 关键跨页面数据一致，可复位 |
| G3 Mobile Chain | 完成产品、预约、商城、转介绍和会员链 | 所有有效 CTA 有动作，正常/异常可演示 |
| G4 PC Chain | 完成全部主菜单列表/详情/动作 | 总部/门店权限和下钻正确，无装饰菜单 |
| G5 Contract | 补 API、事件、错误、幂等、审计 | Mock 与真实 Adapter 边界明确 |
| G6 Verification | 静态、runtime、响应式、权限、链路测试 | 自动化证据覆盖所有主链；人工视觉复核通过 |
| G7 Publish | GitHub Pages 发布与手机验证 | HTTPS 链接可打开，移动端链路可完成 |
| G8 Integration | 真实接口联调、SIT、UAT/Pilot | PENDING_INTEGRATION 用例逐项关闭 |

## 12. 交付物

- 更新后的无边画布。
- 可切换角色和场景的 Clickable HTML。
- GitHub Pages 手机访问链接。
- BRD V2 与范围决策记录。
- Persona/Journey/Scenario/Use Case/Screen Traceability Matrix。
- Demo Data Dictionary 与 fixtures。
- 前后端接口、事件、权限、幂等和审计文档。
- OpenAPI/Mock API。
- Test Cases：Prototype、Contract、Integration、SIT、UAT/Pilot 分层。
- 当前验证报告及浏览器证据。

## 13. 当前开放项

1. 当前积分商城页面截图/录屏或可访问入口。
2. 商城商品、积分价值、库存、领取/配送、取消与冲正规则。
3. 预约服务目录、时长、容量、可预约窗口、改期/取消规则。
4. 产品、保修、服务记录的 SoT 与字段来源。
5. CRM/SCRM/YS 对预约、产品、商城分别承担什么职责。
6. 家庭协同是否从 Conditional 调整为 V2 主链。
7. PC 端配置发布是否仅做演示，还是纳入实际建设范围。

## 14. 推荐实施方案

不继续修补现有 14 页面交付包。以现有无边画布为基线建立 V2 数据层和 Canonical 页面清单，再逐域替换 HTML：

1. 先完成画布和统一 Demo Store。
2. 第一批实现“产品 → 预约 → 门店履约”。
3. 第二批实现“积分 → 商城 → 兑换履约”。
4. 第三批补全转介绍、会员全景和全部 PC 模块。
5. 最后统一契约、测试、文档和 GitHub Pages 发布。

这样既能保持 ZIP 视觉一致，也能让演示从“假页面”升级为可验证的业务系统。
