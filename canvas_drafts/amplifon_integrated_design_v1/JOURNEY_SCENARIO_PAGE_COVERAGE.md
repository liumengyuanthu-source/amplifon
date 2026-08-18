# Amplifon Phase 1 Persona / Journey / Scenario / Use Case 页面覆盖矩阵

状态：实施基线（2026-08-18）。本文件用于把无边画布、Clickable HTML、接口契约、字段和测试 Gate 对齐；所有演示数据不得被解释为生产事实。

## Persona 与演示档案

| Persona | 演示角色 | 主要页面 | 演示数据 | 验收重点 |
|---|---|---|---|---|
| PER-01 王阿姨 | MEMBER / L3 金卡 / 推荐人 | MP-HOME-01、MP-BENEFITS-01、MP-POINTS-01、MP-PRODUCTS-01、MP-STORES-01、MP-MALL-01、MP-REFERRAL-01~04 | 会员姓名王秀兰；脱敏名王**；微信昵称“爱听戏的王阿姨”；可用积分从 1,260 随奖励与兑换变化 | 银龄可读、名字来源分离、四种分享、进度与积分可追溯 |
| PER-02 李叔叔 | INVITEE / 被介绍新客 | MP-REFERRAL-03、MP-REFERRAL-04 | 李**、M-DEMO-LI-001、资格/授权/绑定/到店状态 | 授权前说明、冲突可解释、绑定结果可追溯 |
| PER-03 陈老师 | STORE_STAFF / 门店验配师 | PC-STORE-01、PC-EXCEPTION-01、MP-STORE-DETAIL-01 | STORE-XUHUI 范围锁定 | 仅本店权限、补绑和人工处理留审计 |
| PER-04 周经理 | HQ_OPERATOR / 总部运营 | PC-DASHBOARD-01、PC-ANALYTICS-01、PC-REWARDS-01、PC-MEMBERS-01、PC-AMBASSADORS-01、PC-REPORTS-01、PC-RULES-01 | GLOBAL → REGION → AREA → CITY → STORE | 逐级下钻、指标证据、对账、按需报告、规则版本 |
| PER-05 Jason | IT_OWNER / IT 负责人 | 全部开发交付与后台证据页 | SYSTEM_METADATA 范围 | Owner、SoT、接口样例、字段映射、错误码、审计和 Gate 明确 |

## Journey 覆盖

| Journey | 页面与可点击链 | 数据 / operation | Gate |
|---|---|---|---|
| J01 推荐触达 | MP-REFERRAL-01 → MP-REFERRAL-02 | createInvitation；四种 share channel | 分享动作写 share_event_id、channel、invitation_id |
| J02 权益理解 | MP-BENEFITS-01、MP-REFERRAL-01、MP-REFERRAL-03 | getBenefits、getReferralRules | 奖励、时效、适用条件和未知项可理解 |
| J03 身份校核与绑定 | MP-REFERRAL-03 → PC-STORE-01 → PC-EXCEPTION-01 | checkReferralEligibility、bindReferral、submitBindingReview | 重复/保护期/已有会员/权限拒绝分支可解释 |
| J04 到店测听 | MP-SERVICE-01、MP-HEARING-TEST-01、MP-STORES-01 → MP-STORE-DETAIL-01、MP-REFERRAL-04 | getStores、getStoreDetail、ingestBusinessEvent | 保留听力测试；服务诉求引导门店/400，本期无预约链 |
| J05 购机/退机与结算 | MP-REFERRAL-04 → MP-POINTS-01 → PC-REWARDS-01 / PC-EXCEPTION-01 | getReferralProgress、getPointsAccounts、getRewardReconciliation | REWARDED / CLAWED_BACK 产生可审计流水 |
| J06 会员积分与权益 | MP-BENEFITS-01 → MP-POINTS-01 → MP-MALL-01 → MP-MALL-PRODUCT-01 → MP-MALL-ADDRESS-01 → MP-MALL-CONFIRM-01 | getPointsAccounts、getMallCatalog、getMallProduct、getAddresses、upsertAddress、createRedemption | 兑换只扣可用积分；余额和订单同步变化 |
| J07 售后服务与提醒 | MP-HOME-01、MP-SERVICE-01、MP-PRODUCTS-01 → MP-PRODUCT-DETAIL-01、MP-STORES-01 → MP-STORE-DETAIL-01 | getServiceSummary、getProducts、getProductDetail、getStores、getStoreDetail | 产品/门店现有能力保留；失败时联系门店 |
| J08 再推荐循环 | MP-REFERRAL-04 → MP-REFERRAL-01 | getReferralProgress、createInvitation | 完成服务后可再次发起邀请，关系不串单 |

## Scenario 与 Use Case

| Scenario | Use Case | 前端链 | 后台链 | 验收结果 |
|---|---|---|---|---|
| SCN-01 王阿姨推荐李叔叔 | UC-01、UC-02、UC-03 | MP-REFERRAL-01 → 02 → 03 → 04 → MP-POINTS-01 | PC-STORE-01 → PC-ANALYTICS-01 → PC-REWARDS-01 | CREATED→SHARED→VIEWED→AUTHORIZED→BOUND→ARRIVED→TESTED→PURCHASED→REWARDED；退机可 CLAWED_BACK |
| SCN-02 会员查看现在能用什么 | UC-04 | MP-HOME-01、MP-BENEFITS-01、MP-POINTS-01、MP-MY-01、MP-PRODUCTS-01、MP-MALL-01 | PC-MEMBERS-01 | 等级、可用积分、定级积分、权益、产品和兑换入口清楚 |
| SCN-03 门店解释权益/处理补绑 | UC-04、UC-05 | MP-MEMBER-CODE-01、MP-STORE-DETAIL-01、MP-REFERRAL-03 | PC-STORE-01、PC-EXCEPTION-01 | 本店范围锁定；人工动作留理由、操作者与时间 |
| SCN-04 重复推荐、退机和迁移异常 | UC-03、UC-05、UC-06 | MP-REFERRAL-03、MP-REFERRAL-04、MP-POINTS-01 | PC-EXCEPTION-01、PC-REWARDS-01、PC-AMBASSADORS-01、PC-RULES-01、PC-REPORTS-01 | 异常不静默结算；对账、迁移、规则版本和报告证据可查 |

## 开发与验收 Gate

| Gate | 通过条件 | 当前状态 |
|---|---|---|
| G0 范围 | Phase 1 不新增预约流程、不做家庭协同；现有产品/门店/商城保留 | PROTOTYPE_READY |
| G1 设计 | 28 个 Phase 1/Conditional Canonical Screen 均关联 Persona/Journey/Scenario/Use Case/Criteria/状态 | 自动验证 |
| G2 可点击链 | 19 个小程序页面、10 个 PC 页面/视图；所有主入口和后台 8 个导航均可达 | 浏览器验证 |
| G3 数据与接口 | 34 个 operation、Demo Store 5 个 operational actor、L1–L4 等级、产品/门店/商城/组织/积分共享状态 | 契约验证；真实接口待 IT |
| G4 安全与联调 | 鉴权、组织权限、PII、幂等、错误码、审计、真实 SoT、SLA、样例报文通过 | PENDING_INTEGRATION |
| G5 Pilot | 王阿姨端到端、门店补绑、总部对账、退机扣回、商城兑换在 Pilot 数据上通过 | PENDING_INTEGRATION |

## 明确排除

- 不设计新的服务项目、日期、时段、确认、改期或取消预约链；相关诉求引导门店或 400。
- 家庭协同不进入本期。
- PC 仅为可交互演示；生产规则发布、真实下载、真实消息触达和自动处置均需后端及权限支持。
