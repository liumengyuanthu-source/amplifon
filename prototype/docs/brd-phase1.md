# 安湃声 Phase 1 开发业务需求说明

## 1. 基线与边界

本说明追踪当前可点击原型的 20 个小程序页面和 10 个 PC 视图。原型以 `AmplifonDemoStore` 的 localStorage 演示状态为唯一事实源；示例姓名、积分、门店和指标均不是生产数据。群脉客户直签，供应商、接口权限、真实数据归属和费用不在本交付中；其是否承载 CRM/SCRM 的具体能力由 Amplifon IT 确认。

| Phase 1 功能项 | 状态 | 交付边界 |
|---|---|---|
| 产品、门店、听力测试、积分商城/积分 | 保留并复用现有域 | 原型保留入口和演示闭环，不新建产品、门店、测听、商城、库存或积分后台。|
| 会员身份、会员码、权益、服务摘要 | 保留展示 | 真实会员/权益身份和会员码刷新依赖接口；昵称只用于展示。|
| 转介绍 R1–R4 | 新增 Phase 1 能力 | 邀请、资格校核、绑定、阶段与奖励的真实规则及事实事件需接口联调。|
| PC 总部/门店驾驶舱 | 可交互演示 | 仅消费同一 DemoStore；总部用右侧组织 Tab 切换范围，门店锁定本店。|
| 预约入口 | 仅到达现有流程 | R3 `BOUND` 后可选择门店并到达 `appointment.html`；页面仅展示既有流程字段，绝不创建预约对象、预约 ID、写状态、提交或同步。预约提交/同步：OUT OF SCOPE。|
| 家庭协同、家庭成员授权 | 不在本期 | 不展示、不存储、不同步。|
| 定期推送、订阅、自动报告推送 | 不在本期 | 报告仅允许用户按需生成/导出；不得自动触达。|

## 2. 角色、场景与验收

PC 组织层级的 canonical runtime path 为 `HQ → REGION → CITY → STORE`，用户界面显示为“总部 → 大区 → 城市 → 门店”。

| ID | 角色/场景 | 触发与前置条件 | 正常路径 | 异常/业务规则 | Status / gate | Evidence |
|---|---|---|---|---|---|---|
| BRD-01 | 访客「上善若水」浏览首页 | 打开 `MP-HOME-01`；`identity.mode=GUEST` | `?identity=guest` 渲染昵称；可去服务、听测、门店和商城浏览 | 会员私有模块由 `[data-member-private]` 隐藏；不可见积分/订单/地址 | LOCAL PASS / I-01 | TC-01；`validate-identity-states.mjs` |
| BRD-02 | 已绑定会员「王阿姨」查看会员体验 | `mode=MEMBER`、`memberId=MEM-WANG-001` | 首页/我的的 `[data-display-salutation]` textContent 为王阿姨，等级和私有模块可见 | `wechatNickname` 与 CRM 名称不可混用；真实资料以后台授权结果为准 | LOCAL PASS / I-01 | TC-02；`validate-identity-states.mjs` |
| BRD-03 | 受邀新客「李伯伯」接受邀请 | R3 带 `?invitee=1`；尚未绑定 | 展示受邀称呼和昵称，输入手机号后四位；本地 `8826` 通过，推进 AUTHORIZED→BOUND | 非 `8826` 显示“联系门店”；真实资格、保护期、撤回、手机号授权由服务端判断 | INTEGRATION REQUIRED / I-04 | TC-08/TC-09/TC-25；`validate-referral-runtime.mjs` |
| BRD-04 | 会员发起推荐 | 会员进入 R1/R2 | R1→R2，`data-action="share"` 打开四渠道本地分享；分享后显示“查看邀请进度”；同一 referral 记录推进到 SHARED | 分享、海报、相册、剪贴板均不调用外部能力；真实微信/海报服务为联调项 | LOCAL PASS / I-04 | TC-06/TC-07；`validate-referral-runtime.mjs` |
| BRD-05 | 推荐进度与奖励 | `REF-DEMO-001` 已 `BOUND`；会员进入 R4 | 自动显示李伯伯“已绑定 / 待测听”；为还原三卡片参考稿，另显示 2 条带“历史演示”标识的视觉样例，并在页内声明生产数据与到账状态以 SCRM／IT 接口为准 | 当前可交互记录只有 `REF-DEMO-001`；历史演示卡不写入 DemoStore、不作为接口事实、不参与当前状态推进。入口仅会员可见；ARRIVED、TESTED、PURCHASED、奖励及扣回只能由真实事实事件驱动 | INTEGRATION REQUIRED / I-04 | TC-10/TC-11/TC-26；`validate-referral-runtime.mjs` |
| BRD-06 | 积分兑换 | 已验证会员、SKU 可用、余额足够 | 地址→确认；`data-confirm` 调用本地 `redeemPoints`，2680→1480，生成本地订单 | 非会员、余额不足、重复提交分别禁用/提示/幂等；真实库存、订单、积分账本和地址不写入 | LOCAL PASS / I-03 | TC-12/TC-13/TC-14/TC-15；`validate-commerce-runtime.mjs` |
| BRD-07 | 门店/服务诉求 | 任何身份进入服务、门店、听力测试 | 浏览现有产品/门店/听力测试入口；选择徐汇门店统一写入 canonical `STORE-XUHUI-001`，并与会员、推荐范围和 PC 门店一致 | 普通服务链路不被 referral 上下文改写；电话/导航仅记录本地意图；旧 `STORE-XH-001` 仅由状态迁移 crosswalk 接受 | LOCAL PASS / I-02 | TC-16/TC-23；`validate-business-runtime.mjs` |
| BRD-10 | 李伯伯从 R3 进入预约入口 | R3 本地授权完成；`REF-DEMO-001` 为 `BOUND` | **R3 BOUND → 门店列表 → 预约入口**：`stores.html?flow=referral&invitee=LEAD-DEMO-001` 选择门店后到达 `appointment.html?flow=referral&store=STORE-XUHUI-001`；保留 `referral_id`、`invitee_lead_id`、`store_id` 与 `source=referral` 本地上下文 | 到达页面仍为 `BOUND`；仅显示既有预约流程字段。无预约写状态、字段、事件、对象、ID、API；预约提交/同步：OUT OF SCOPE。生产接口、鉴权和字段以 IT 证据为准 | LOCAL PASS / I-02 | TC-31/TC-32/TC-33/TC-34；`validate-referral-runtime.mjs` / `validate-business-runtime.mjs` |
| BRD-08 | 门店员工处理本店 | 打开 `PC-DASHBOARD-STORE` | 读取同一 referral 记录，按 `STORE-XUHUI-001` 范围渲染 | 无总部入口、无跨店切换；服务端是最终权限控制点 | LOCAL PASS / I-05 | TC-19/TC-20；`validate-dashboard-drilldown.mjs` |
| BRD-09 | 总部运营分析 | 打开 `PC-DASHBOARD-HQ` | 通过右侧 `总部 / 大区 / 城市 / 门店` Tab 切换组织范围；按近一周、近一月或自定义周期查看累计转介绍、预约、进店、测听、购机及转化比例，并筛选推荐明细 | 层级映射来自 `shared/organization-hierarchy.js`；范围必须经过服务端授权；进入预约页面不计为预约成功；真实 KPI、时间口径、组织树和审计未接入 | LOCAL PASS / I-05 | TC-18/TC-20/TC-27；`validate-dashboard-drilldown.mjs` / `validate-dashboard-summary-runtime.mjs` |
| BRD-11 | 小程序监测 | 总部运营进入 `PC-ANALYTICS-01` | 使用微信 We分析原生后台查看访问人数、打开次数、访问页面数、趋势与页面分析；原型仅还原其信息结构并列出 Amplifon 事件码 | 不自建分析 Dashboard；分享事件只代表发起/点击，不代表实际转发成功；生产事件、导出与 API 待 IT 确认 | INTEGRATION REQUIRED / I-06 | TC-35；`validate-pc-operations-restructure.mjs` |
| BRD-12 | SCRM 运营与按需报告 | 总部或门店运营进入推荐、奖励、会员和报告模块 | 奖励按组织/等级/时间/类型筛选；会员按玲珑、银卡、金卡、复聪大使统计；报告按组织多选、时间、活动与指标生成 Excel | 推荐、奖励、会员、规则事实源属于群脉 SCRM；规则与异常仅 IT 角色；复聪大使迁移只保留一次性报告；不提供定期推送 | INTEGRATION REQUIRED / I-06 | TC-36/TC-37；I-04/I-05/I-06；`validate-pc-operations-restructure.mjs` |

## 3. 功能清单与可追溯要求

| FR | 功能 | 页面/状态 | 验收条件 |
|---|---|---|---|
| FR-01 | 三态身份 | 首页、我的、权益、积分商城 | GUEST、MEMBER、INVITEE 仅呈现各自允许数据；昵称不作业务主键。|
| FR-02 | 会员与权益入口 | 服务、会员码、权益、我的 | 可点击、可返回；未知/失效/权限失败提供门店或 400 兜底。|
| FR-03 | 现有能力复用 | 听力测试、产品、门店、积分商城 | 保留本地选择、筛选和导航；真实读取/写入不被演示状态伪装为生产成功。|
| FR-04 | 商城兑换 | 商城、商品、地址、确认兑换 | 会员可完成本地一次兑换，余额/流水/订单一致；重复点击不重复扣分。|
| FR-05 | 推荐邀请 | R1、R2 | 可查看规则、海报和四种分享意图；四渠道均有本地事件证据。|
| FR-06 | 被介绍人绑定 | R3 | 先校验后绑定；错误不产生关系；真实授权、保护期、重复规则不由客户端判断。|
| FR-07 | 进度与奖励 | R1、R2 分享反馈、“我的”、R4、积分、PC 奖励/分析 | 会员可从移动端入口回到同一 R4；当前关系 ID、阶段和 PC 证据保持一致。R4 的两条历史卡必须持续标识为演示，不得进入 PC 统计或奖励流水；真实奖励金额、时效、扣回待确认。|
| FR-08 | PC 权限与组织范围 | HQ/Store dashboard、PC 模块页 | 总部通过右侧四级组织 Tab 切换授权范围，门店锁定本店；所有真实导出均需服务端鉴权与审计。|
| FR-09 | PC 四层运营架构 | 经营 Dashboard、We分析、SCRM 推荐/奖励/会员、报告中心、IT 规则/异常 | 总部看到四类工作台；门店只看到本店 Dashboard、SCRM 运营与报告；We分析标记微信原生能力；规则/异常标记 IT 授权；报告只按需生成，绝无定期推送。|
| FR-10 | 转介绍预约入口交接 | R3、门店列表、预约入口 | R3 BOUND → 门店列表 → 预约入口；只传递转介绍/门店上下文并记录页面到达，不提交或同步预约。|

## 3.1 转介绍至预约入口的边界

- 唯一可交付点击链为 **R3 BOUND → 门店列表 → 预约入口**。本地 DemoStore 在 R3 完成 `VIEWED → AUTHORIZED → BOUND` 后，仅保存 `referral.storeId`、`referral.inviteeLeadId`、`store.selectedStoreId` 并导航。
- `appointment.html` 是既有门店预约流程的展示入口：姓名、脱敏手机号、日期、时间和服务人员均为 display-only existing-flow fields；其生产接口、字段、鉴权、可用性和 source of truth 必须由 Amplifon IT 提供证据。
- **预约提交/同步：OUT OF SCOPE。** 不创建预约实体、预约 ID、预约状态或写字段；不记录提交、确认或同步事件；“确认预约”仅反馈边界文案。

## 4. 状态、隐私与非功能要求

- 每个接口消费页必须处理 loading、empty、error、permission-denied；转介绍还须处理 duplicate、protection conflict、expired；不得以示例值覆盖失败态。
- 手机端目标 320–430px，核心正文不少于 14px、触控目标不少于 44px；PC 驾驶舱按 1440×900 验证。
- 写入类联调必须携带 correlation/request ID、幂等键和审计主体/范围。UI 隐藏不是授权控制。
- 手机号、CRM 姓名、地址、序列号等 PII 在界面只显示脱敏值；本地原型不应发送网络请求。

## 5. 联调前开放项

Amplifon IT 确认 Owner：实际 API host/鉴权、OpenID/UnionID/会员关联、CRM/SCRM/群脉职责、产品/门店/听测/积分现有接口字段、组织树与角色、保护期/奖励/扣回规则、错误码、审计、KPI 口径与刷新 SLA、导出与保留策略。任何未确认项均不得被前端假定为可用。
