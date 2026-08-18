# 安湃声无边画布 V2：页面、功能与场景追溯矩阵（已废止）

> **历史版本，请勿用于实施。** 该版本包含已确认不在本期的预约、家庭协同和商城后台页面。当前权威范围见 `AMPLIFON_PHASE1_SCOPE_BASELINE_0818.md`；当前功能与字段映射见 `AMPLIFON_FUNCTION_FIELD_MAPPING_0818.md`。

版本：Draft V0.1  
关联蓝图：`AMPLIFON_CANVAS_V2_COMPLETION_BLUEPRINT.md`  
用途：作为无边画布 `traceability-data.js`、HTML 路由、Mock 数据、API 契约和 Test Case 的共同输入。

## 1. ID 约定

- Role：`MEMBER`、`REFERRED_GUEST`、`STORE_FITTER`、`STORE_MANAGER`、`HQ_OPS`、`IT_AUDITOR`
- Journey：原有 `J01-J08`；新增 `J09` 产品生命周期、`J10` 预约履约、`J11` 商城兑换、`J12` 运营配置与审计
- Scenario：原有 `SCN-01-SCN-04`；新增 `SCN-05-SCN-10`
- Use Case：原有 `UC-01-UC-06`；新增 `UC-07-UC-15`
- Phase：`V2-MAIN`、`V2-CONDITIONAL`
- Readiness：`SOURCE_READY`、`IA_READY_SOURCE_PENDING`、`CONTRACT_PENDING`

## 2. 移动端追溯矩阵

| Screen ID | 页面/功能 | Role | Journey | Scenario | Use Case | 核心实体 | PC/系统承接 | Phase/Readiness |
|---|---|---|---|---|---|---|---|---|
| MP-HOME-01 | 首页；服务、预约、推荐、积分/商城摘要 | MEMBER | J06,J07,J09,J10,J11 | SCN-02,SCN-05,SCN-06 | UC-04,UC-07,UC-08,UC-11 | Member,Product,Appointment,PointsAccount | Member/Profile、Dashboard | V2-MAIN / SOURCE_READY |
| MP-SERVICE-01 | 服务首页；产品、档案、预约、联系门店 | MEMBER | J04,J07,J09,J10 | SCN-02,SCN-05 | UC-07,UC-08 | Product,ServiceRecord,Appointment,Store | Product/Service、Appointment | V2-MAIN / SOURCE_READY |
| MP-HEARING-01 | 听力档案与重新测听入口 | MEMBER | J04,J09,J10 | SCN-05 | UC-07,UC-08 | HearingRecord,ServiceRecord | Service Record、CRM/YS 待确认 | V2-MAIN / CONTRACT_PENDING |
| MP-CONTACT-01 | 门店/验配师联系信息 | MEMBER,REFERRED_GUEST | J04,J07,J10 | SCN-01,SCN-05,SCN-10 | UC-08 | Store,StaffUser | Organization/Store | V2-MAIN / CONTRACT_PENDING |
| MP-PRODUCT-01 | 我的产品列表 | MEMBER | J09 | SCN-05,SCN-10 | UC-07 | ProductOwnership,Product | Product Ownership | V2-MAIN / CONTRACT_PENDING |
| MP-PRODUCT-02 | 产品详情与保修 | MEMBER | J09 | SCN-05,SCN-10 | UC-07 | Product,ProductOwnership,Warranty | Member 360、Product | V2-MAIN / CONTRACT_PENDING |
| MP-PRODUCT-03 | 保养周期与预约入口 | MEMBER | J07,J09,J10 | SCN-05 | UC-07,UC-08 | Product,ServicePlan,Appointment | Appointment、Service Record | V2-MAIN / CONTRACT_PENDING |
| MP-PRODUCT-04 | 服务/维修记录 | MEMBER | J07,J09 | SCN-05,SCN-10 | UC-07 | ServiceRecord,Product | Service Record | V2-MAIN / CONTRACT_PENDING |
| MP-APPT-01 | 选择预约人 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-01,SCN-05 | UC-08 | Member,Lead,Consent | Appointment、Member 360 | V2-MAIN / SOURCE_READY |
| MP-APPT-02 | 选择服务 | MEMBER,REFERRED_GUEST | J04,J09,J10 | SCN-01,SCN-05 | UC-08 | ServiceCatalog,Product | Appointment、Slot Capacity | V2-MAIN / SOURCE_READY |
| MP-APPT-03 | 选择门店和时间 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-01,SCN-05,SCN-10 | UC-08 | Store,TimeSlot,Appointment | Appointment Calendar、Slot Capacity | V2-MAIN / SOURCE_READY |
| MP-APPT-04 | 预约确认与提交 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-01,SCN-05,SCN-10 | UC-08 | Appointment,Consent,IdempotencyRecord | Appointment Detail、Audit | V2-MAIN / SOURCE_READY |
| MP-APPT-05 | 预约结果 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-01,SCN-05,SCN-10 | UC-08 | Appointment,AuditLog | Appointment Calendar、Dashboard | V2-MAIN / SOURCE_READY |
| MP-APPT-06 | 我的预约列表 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-01,SCN-05,SCN-07 | UC-09 | Appointment,Visit | Appointment Calendar | V2-MAIN / CONTRACT_PENDING |
| MP-APPT-07 | 预约详情与状态时间线 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-01,SCN-05,SCN-07 | UC-09 | Appointment,Visit,AuditLog | Appointment Detail | V2-MAIN / CONTRACT_PENDING |
| MP-APPT-08 | 改期/取消 | MEMBER,REFERRED_GUEST | J04,J10 | SCN-05,SCN-07,SCN-10 | UC-09 | Appointment,TimeSlot,AuditLog | Appointment Action | V2-MAIN / CONTRACT_PENDING |
| MP-BENEFITS-01 | 等级、权益、积分和商城入口 | MEMBER | J02,J06,J11 | SCN-02,SCN-06 | UC-04,UC-11 | TierAccount,Benefit,PointsAccount | Member/Tier、Rule | V2-MAIN / SOURCE_READY |
| MP-MEMBER-CODE-01 | 会员码展示/刷新/失效 | MEMBER | J06 | SCN-02,SCN-03,SCN-10 | UC-04 | MemberCode,Member | Member 360、Store Workbench | V2-MAIN / SOURCE_READY |
| MP-POINTS-01 | 双积分账户与商城引导 | MEMBER | J05,J06,J11 | SCN-02,SCN-04,SCN-06 | UC-03,UC-04,UC-11 | PointsAccount,PointsTransaction | Points Recon、Mall | V2-MAIN / SOURCE_READY |
| MP-POINTS-02 | 积分流水、到期、冻结、冲正 | MEMBER | J05,J06,J11 | SCN-02,SCN-04,SCN-06,SCN-10 | UC-03,UC-11 | PointsTransaction,Reward,RedemptionOrder | Points Detail | V2-MAIN / SOURCE_READY |
| MP-MALL-01 | 商城首页、分类、搜索、余额 | MEMBER | J06,J11 | SCN-06,SCN-10 | UC-11 | MallProduct,PointsAccount,Inventory | Mall Catalog、Inventory | V2-MAIN / IA_READY_SOURCE_PENDING |
| MP-MALL-02 | 商品详情、规格、库存、规则 | MEMBER | J11 | SCN-06,SCN-10 | UC-11 | MallProduct,Inventory,RuleVersion | Mall Product、Inventory | V2-MAIN / IA_READY_SOURCE_PENDING |
| MP-MALL-03 | 兑换确认 | MEMBER | J11 | SCN-06,SCN-10 | UC-11 | RedemptionOrder,PointsAccount,Inventory | Mall Order、Points Recon | V2-MAIN / IA_READY_SOURCE_PENDING |
| MP-MALL-04 | 兑换结果与失败分支 | MEMBER | J11 | SCN-06,SCN-08,SCN-10 | UC-11,UC-12 | RedemptionOrder,PointsTransaction,AuditLog | Mall Order、Exception | V2-MAIN / IA_READY_SOURCE_PENDING |
| MP-MALL-05 | 兑换订单列表 | MEMBER | J11 | SCN-06,SCN-08 | UC-12 | RedemptionOrder | Mall Order List | V2-MAIN / IA_READY_SOURCE_PENDING |
| MP-MALL-06 | 兑换订单详情与履约时间线 | MEMBER | J11 | SCN-06,SCN-08,SCN-10 | UC-12 | RedemptionOrder,Inventory,AuditLog | Mall Order Detail、Exception | V2-MAIN / IA_READY_SOURCE_PENDING |
| MP-REFERRAL-01 | 推荐规则与发起邀请 | MEMBER | J01,J02,J08 | SCN-01 | UC-01 | ReferralRule,Referral | Referral List、Rule | V2-MAIN / SOURCE_READY |
| MP-REFERRAL-02 | 海报/微信分享/邀请码兜底 | MEMBER | J01,J08 | SCN-01,SCN-10 | UC-01 | Referral,ShareEvent | Referral Detail、Audit | V2-MAIN / SOURCE_READY |
| MP-REFERRAL-03 | 好友落地、授权、校核、绑定 | REFERRED_GUEST,STORE_FITTER | J02,J03,J04 | SCN-01,SCN-03,SCN-04 | UC-02,UC-05 | Lead,Consent,Binding,EligibilityCheck | Binding Review、Exception | V2-MAIN / SOURCE_READY |
| MP-REFERRAL-04 | 邀请进度、奖励和扣回 | MEMBER | J03,J04,J05,J08 | SCN-01,SCN-04,SCN-10 | UC-01,UC-03 | Referral,Binding,Reward,PointsTransaction | Referral Detail、Points Recon | V2-MAIN / SOURCE_READY |
| MP-MY-01 | 我的；产品、预约、兑换订单、帮助入口 | MEMBER | J06,J07,J09,J10,J11 | SCN-02,SCN-05,SCN-06 | UC-04,UC-07,UC-09,UC-12 | Member,Product,Appointment,RedemptionOrder | Member 360 | V2-MAIN / SOURCE_READY |
| MP-PROFILE-01 | 个人资料、授权与隐私 | MEMBER,REFERRED_GUEST | J03,J06 | SCN-01,SCN-02 | UC-02,UC-04 | Member,Lead,Consent | Member 360、Audit | V2-MAIN / CONTRACT_PENDING |
| MP-ORDER-01 | 订单入口；区分商城兑换和外部订单 | MEMBER | J05,J11 | SCN-02,SCN-06 | UC-12 | RedemptionOrder,ExternalOrderReference | Mall Order、外部系统待确认 | V2-MAIN / CONTRACT_PENDING |
| MP-HELP-01 | 帮助、错误反馈、联系门店 | MEMBER,REFERRED_GUEST | J03,J04,J07,J10,J11 | SCN-01,SCN-02,SCN-10 | UC-02,UC-08,UC-11 | HelpArticle,SupportCase,Store | Exception/Support 待确认 | V2-MAIN / CONTRACT_PENDING |
| MP-FAMILY-01 | 家庭成员入口 | MEMBER | J07,J10 | SCN-02,SCN-05 | UC-08 | FamilyRelation,Consent | Member 360 | V2-CONDITIONAL / SOURCE_READY |
| MP-FAMILY-02 | 家庭授权管理 | MEMBER | J03,J07,J10 | SCN-02,SCN-05 | UC-08 | FamilyRelation,Consent,AuditLog | Member 360、Audit | V2-CONDITIONAL / SOURCE_READY |
| MP-FAMILY-03 | 家庭服务协助 | MEMBER | J07,J10 | SCN-05 | UC-08,UC-09 | FamilyRelation,Appointment,ServiceRecord | Appointment、Service Record | V2-CONDITIONAL / SOURCE_READY |

## 3. PC 后台追溯矩阵

| Screen ID | 页面/功能 | Role | Journey | Scenario | Use Case | 核心实体 | 关键权限/动作 | Phase/Readiness |
|---|---|---|---|---|---|---|---|---|
| PC-DASHBOARD-HQ | 总部看板 | HQ_OPS,IT_AUDITOR | J03,J05,J06,J10,J11,J12 | SCN-04,SCN-07,SCN-08,SCN-09,SCN-10 | UC-03,UC-06,UC-10,UC-12,UC-15 | MetricSnapshot,Organization | 已授权组织范围；只允许逐级下钻 | V2-MAIN / SOURCE_READY |
| PC-DASHBOARD-STORE | 门店看板 | STORE_MANAGER,STORE_FITTER | J03,J04,J05,J06,J10,J11 | SCN-03,SCN-07,SCN-08,SCN-10 | UC-05,UC-10,UC-12 | MetricSnapshot,Store,Task | 门店范围锁定 | V2-MAIN / SOURCE_READY |
| PC-DASHBOARD-DRILL | 组织逐级下钻 | HQ_OPS,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-15 | Organization,MetricSnapshot | GLOBAL→REGION→AREA→CITY→STORE | V2-MAIN / SOURCE_READY |
| PC-METRIC-DETAIL | 指标口径与趋势 | HQ_OPS,STORE_MANAGER,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-15 | MetricDefinition,MetricSnapshot | 门店只能看本店；IT 只读 | V2-MAIN / CONTRACT_PENDING |
| PC-REFERRAL-LIST | 邀请/绑定列表 | STORE_FITTER,STORE_MANAGER,HQ_OPS | J01,J03,J04,J05 | SCN-01,SCN-03,SCN-04 | UC-01,UC-02,UC-05 | Referral,Binding,Lead | 组织范围过滤 | V2-MAIN / CONTRACT_PENDING |
| PC-REFERRAL-DETAIL | 推荐关系、节点、奖励、审计 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J01,J03,J04,J05 | SCN-01,SCN-03,SCN-04 | UC-01,UC-02,UC-03,UC-05 | Referral,Binding,Reward,AuditLog | 脱敏；IT 只读 | V2-MAIN / CONTRACT_PENDING |
| PC-BINDING-REVIEW | 补绑、重复、保护期核对 | STORE_FITTER,STORE_MANAGER | J03,J04 | SCN-03,SCN-04,SCN-10 | UC-02,UC-05 | Binding,EligibilityCheck,ExceptionCase | 后端鉴权、幂等、审计 | V2-MAIN / SOURCE_READY |
| PC-POINTS-RECON | 积分和奖励对账列表 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J05,J06,J11,J12 | SCN-04,SCN-08,SCN-09,SCN-10 | UC-03,UC-12 | PointsTransaction,Reward,RedemptionOrder | 门店本店；IT 只读 | V2-MAIN / CONTRACT_PENDING |
| PC-POINTS-DETAIL | 流水、事件与规则证据 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J05,J06,J11,J12 | SCN-04,SCN-08,SCN-09 | UC-03,UC-12 | PointsTransaction,BusinessEvent,RuleVersion | 脱敏、可追溯 | V2-MAIN / CONTRACT_PENDING |
| PC-POINTS-ACTION | 确认/驳回/重试/冲正申请 | STORE_MANAGER,HQ_OPS | J05,J06,J11,J12 | SCN-04,SCN-08,SCN-10 | UC-03,UC-12 | ExceptionCase,PointsTransaction,AuditLog | 写操作需权限、原因和幂等 | V2-MAIN / CONTRACT_PENDING |
| PC-MEMBER-LIST | 会员搜索、等级和状态 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J03,J06,J09,J10,J11 | SCN-02,SCN-03,SCN-05,SCN-06 | UC-04,UC-07,UC-13 | Member,TierAccount,Store | 组织范围、PII 脱敏 | V2-MAIN / CONTRACT_PENDING |
| PC-MEMBER-360 | 会员产品、服务、预约、积分、推荐全景 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J03,J04,J05,J06,J07,J09,J10,J11 | SCN-01,SCN-02,SCN-03,SCN-05,SCN-06 | UC-04,UC-05,UC-07,UC-09,UC-12,UC-13 | Member,Product,ServiceRecord,Appointment,PointsAccount,Referral | 角色分栏权限；IT 只读 | V2-MAIN / CONTRACT_PENDING |
| PC-TIER-HISTORY | 等级变化与计算证据 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J06,J12 | SCN-02,SCN-09 | UC-04,UC-13,UC-14 | TierAccount,TierHistory,RuleVersion | 不允许 UI 直接改级 | V2-MAIN / CONTRACT_PENDING |
| PC-PRODUCT-OWNERSHIP | 产品和保修信息 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J07,J09 | SCN-05,SCN-10 | UC-07,UC-13 | Product,ProductOwnership,Warranty | CRM/YS SoT 待确认；默认只读 | V2-MAIN / CONTRACT_PENDING |
| PC-SERVICE-RECORD | 保养、维修、测听与关联预约 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J04,J07,J09,J10 | SCN-03,SCN-05,SCN-07 | UC-07,UC-10,UC-13 | ServiceRecord,Product,Appointment,Visit | 门店新增/更新权限待确认 | V2-MAIN / CONTRACT_PENDING |
| PC-APPT-CALENDAR | 日/周预约和门店任务 | STORE_FITTER,STORE_MANAGER,HQ_OPS | J04,J10 | SCN-01,SCN-05,SCN-07,SCN-10 | UC-08,UC-09,UC-10 | Appointment,TimeSlot,StaffUser | 门店只看本店；总部只读汇总 | V2-MAIN / CONTRACT_PENDING |
| PC-APPT-DETAIL | 预约与履约详情 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J04,J09,J10 | SCN-01,SCN-05,SCN-07 | UC-08,UC-09,UC-10 | Appointment,Visit,Product,AuditLog | 角色动作分离 | V2-MAIN / CONTRACT_PENDING |
| PC-APPT-ACTION | 确认、改期、取消、到店、完成、爽约 | STORE_FITTER,STORE_MANAGER | J04,J10 | SCN-07,SCN-10 | UC-10 | Appointment,Visit,ServiceRecord,AuditLog | 写操作需后端鉴权与幂等 | V2-MAIN / CONTRACT_PENDING |
| PC-SLOT-CAPACITY | 服务时长、人员和时段容量 | STORE_MANAGER,HQ_OPS | J10,J12 | SCN-07,SCN-09 | UC-08,UC-10,UC-14 | ServiceCatalog,TimeSlot,CapacityRule | 门店配置/总部模板边界待确认 | V2-MAIN / CONTRACT_PENDING |
| PC-MALL-CATALOG | 商品目录与发布状态 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J11,J12 | SCN-06,SCN-08,SCN-09 | UC-11,UC-12,UC-14 | MallProduct,RuleVersion | 总部编辑；门店只读可见商品 | V2-MAIN / IA_READY_SOURCE_PENDING |
| PC-MALL-PRODUCT | 商品详情/编辑 | HQ_OPS,IT_AUDITOR | J11,J12 | SCN-08,SCN-09 | UC-11,UC-12,UC-14 | MallProduct,RuleVersion,AuditLog | 发布流程待确认；IT 只读 | V2-MAIN / IA_READY_SOURCE_PENDING |
| PC-MALL-INVENTORY | 门店/总仓库存 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J11,J12 | SCN-06,SCN-08,SCN-10 | UC-11,UC-12 | Inventory,Store,MallProduct | 门店本店；库存 SoT 待确认 | V2-MAIN / IA_READY_SOURCE_PENDING |
| PC-MALL-ORDER-LIST | 兑换订单和履约队列 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J11,J12 | SCN-06,SCN-08,SCN-10 | UC-12 | RedemptionOrder,Store | 门店本店履约；总部查看 | V2-MAIN / IA_READY_SOURCE_PENDING |
| PC-MALL-ORDER-DETAIL | 订单、积分、库存、履约和审计 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J05,J11,J12 | SCN-06,SCN-08,SCN-10 | UC-11,UC-12 | RedemptionOrder,PointsTransaction,Inventory,AuditLog | 敏感动作需审计 | V2-MAIN / IA_READY_SOURCE_PENDING |
| PC-AMBASSADOR-BATCH | 迁移批次与完成率 | HQ_OPS,IT_AUDITOR | J06,J12 | SCN-04,SCN-09,SCN-10 | UC-06 | MigrationBatch,Member | 总部操作；IT 只读 | V2-MAIN / CONTRACT_PENDING |
| PC-AMBASSADOR-DETAIL | 迁移映射、权益和异常 | HQ_OPS,IT_AUDITOR | J06,J12 | SCN-04,SCN-09,SCN-10 | UC-06 | MigrationRecord,TierAccount,ExceptionCase,AuditLog | 重试/人工确认需审计 | V2-MAIN / CONTRACT_PENDING |
| PC-EXCEPTION-LIST | 统一异常队列 | STORE_FITTER,STORE_MANAGER,HQ_OPS,IT_AUDITOR | J03,J05,J06,J10,J11,J12 | SCN-03,SCN-04,SCN-07,SCN-08,SCN-10 | UC-03,UC-05,UC-06,UC-10,UC-12 | ExceptionCase,Organization | 组织范围、Owner、SLA | V2-MAIN / SOURCE_READY |
| PC-EXCEPTION-DETAIL | 异常证据、原因、动作、审计 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J03,J05,J06,J10,J11,J12 | SCN-03,SCN-04,SCN-07,SCN-08,SCN-10 | UC-03,UC-05,UC-06,UC-10,UC-12 | ExceptionCase,AuditLog | 处理权限按类型和组织判断 | V2-MAIN / SOURCE_READY |
| PC-REPORT-LIST | 月报任务和历史 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-15 | ReportJob,MetricDefinition | 门店本店；总部已授权范围 | V2-MAIN / CONTRACT_PENDING |
| PC-REPORT-CREATE | 按需生成月报 | STORE_MANAGER,HQ_OPS | J12 | SCN-09,SCN-10 | UC-15 | ReportJob,Organization,RuleVersion | 禁止定期/订阅/自动推送 | V2-MAIN / CONTRACT_PENDING |
| PC-REPORT-DETAIL | 生成状态、口径、下载和有效期 | STORE_MANAGER,HQ_OPS,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-15 | ReportJob,AuditLog | 下载鉴权和过期处理 | V2-MAIN / CONTRACT_PENDING |
| PC-RULE-LIST | 推荐/积分/等级/权益/商城/预约规则 | HQ_OPS,IT_AUDITOR | J05,J06,J10,J11,J12 | SCN-04,SCN-08,SCN-09 | UC-03,UC-08,UC-11,UC-14 | RuleVersion | IT 只读 | V2-MAIN / CONTRACT_PENDING |
| PC-RULE-DETAIL | 规则草稿、校验和版本对比 | HQ_OPS,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-14 | RuleVersion,RuleDraft,AuditLog | 不把演示审批冒充生产流程 | V2-MAIN / CONTRACT_PENDING |
| PC-RULE-PUBLISH | 审批/发布模拟 | HQ_OPS,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-14 | RuleVersion,ApprovalRecord,AuditLog | Demo only；生产审批待确认 | V2-MAIN / CONTRACT_PENDING |
| PC-ROLE-PERMISSION | 角色与组织权限证据 | HQ_OPS,IT_AUDITOR | J12 | SCN-09,SCN-10 | UC-13,UC-14,UC-15 | Role,Permission,Organization | IT 只读；页面不能自行扩权 | V2-MAIN / CONTRACT_PENDING |
| PC-AUDIT-LOG | 统一审计记录 | IT_AUDITOR,HQ_OPS | J12 | SCN-03,SCN-04,SCN-07,SCN-08,SCN-09,SCN-10 | UC-03,UC-05,UC-06,UC-10,UC-12,UC-14,UC-15 | AuditLog,StaffUser | 只读、脱敏、不可前端篡改 | V2-MAIN / CONTRACT_PENDING |

## 4. 主链覆盖矩阵

| 主链 | 起点 | 移动端结束 | PC 承接 | 核心验证 |
|---|---|---|---|---|
| CHAIN-A 产品到预约 | MP-SERVICE-01 | MP-APPT-05/07 | PC-APPT-CALENDAR/DETAIL/ACTION、PC-SERVICE-RECORD | 产品、预约、到店、服务记录一致 |
| CHAIN-B 积分到商城 | MP-POINTS-01 或 MP-BENEFITS-01 | MP-MALL-04/06 | PC-MALL-ORDER-DETAIL、PC-POINTS-DETAIL | 积分、库存、订单、审计一致 |
| CHAIN-C 转介绍到奖励 | MP-REFERRAL-01 | MP-REFERRAL-04/MP-POINTS-02 | PC-REFERRAL-DETAIL、PC-POINTS-RECON | 绑定、业务节点、奖励、扣回一致 |
| CHAIN-D 总部运营 | PC-DASHBOARD-HQ | 不适用 | 下钻→业务列表→详情→异常/审计→报告 | 不跳级、不越权、证据可回查 |
| CHAIN-E 门店运营 | PC-DASHBOARD-STORE | MP 作为会员侧证据 | 预约/会员/补绑/兑换→异常→审计 | 门店范围锁定、动作可追溯 |

## 5. 点击链硬性规则

1. 所有卡片、列表行、主按钮、次按钮、Tab、返回、面包屑和筛选控件必须在交互清单中登记。
2. 有效 CTA 必须满足其一：导航到 Canonical Screen、修改 Demo Store、打开可操作浮层、触发可见的系统状态。
3. 未确认或无权限操作必须显示原因和下一步；不得静默失效。
4. 页面不得自己生成随机业务事实；所有展示数据来自统一 fixture/store。
5. 写操作成功后必须能在相关移动端、PC 和 AuditLog 中观察到一致结果。
6. GitHub Pages 刷新任意深层页面仍可恢复角色和 Demo 状态；所有资源使用相对路径。

## 6. 覆盖 Gate

- 每个 `V2-MAIN` Screen 至少映射 1 Role、1 Journey、1 Scenario、1 Use Case、1 Entity。
- 每个 `UC-01-UC-15` 至少由 1 个移动端或 PC 页面承接，并有 Test Case。
- 每个 `SCN-01-SCN-10` 至少有正常路径或异常路径的可点击证据。
- 每个 PC 主菜单至少有列表/主页；存在实体详情时必须有详情页；存在写操作时必须有动作状态和 AuditLog。
- `IA_READY_SOURCE_PENDING` 页面可进入结构开发，但在当前商城证据补齐前不得通过视觉签署 Gate。
