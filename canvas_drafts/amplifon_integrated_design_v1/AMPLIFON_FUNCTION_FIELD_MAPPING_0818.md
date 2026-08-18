# 安湃声 Phase 1：功能点、报价工作包与字段级映射

版本：V0.1 Draft  
日期：2026-08-18  
权威范围：`AMPLIFON_PHASE1_SCOPE_BASELINE_0818.md`  

## 1. 字段状态口径

| 状态 | 含义 | 本期处理 |
|---|---|---|
| `EXISTING_CONFIRMED` | 现有模型或系统材料明确存在 | 复用 API；启动后确认物理字段名 |
| `EXISTING_UI_OBSERVED` | 录屏看到，但尚未证明系统字段归属 | 保留体验；要求现有 API/字段样例映射 |
| `TO_MAP` | 概念字段已知，物理字段名/关联键待确认 | G1 字段 Gate 完成映射，不默认新增 |
| `NEW_PROJECT` | NTT 项目侧绑定/海报/进度/审计服务新增 | 纳入 M4/M5 设计与开发 |
| `NEW_VENDOR` | CRM/SCRM 侧需扩展字段或接口 | 群脉实施并单独报价；本项目定义 Contract |
| `CONFIG_M6` | SCRM 已有能力上的规则/字段配置 | 仅 M6 条件启用时实施 |
| `DERIVED` | 由已有事件或字段计算，不是 Master 字段 | 记录公式、版本、时效和来源 |
| `ASSUMPTION` | 尚无证据 | 不写成生产事实，保留待确认 |
| `OUT_OF_SCOPE` | 本期不新建 | 仅保留现有入口或外部跳转 |

## 2. 报价功能点对应表

| ID | 报价功能点 | 页面/系统 | 工作包 | 字段组 | 状态/范围说明 |
|---|---|---|---|---|---|
| F01 | 四栏信息架构 + 中央会员码 | MP-HOME/SERVICE/BENEFITS/MY/MEMBER-CODE | wp04,wp05,wp07 | MEMBER、ENTITLEMENT | 新 UI；数据复用 |
| F02 | 首页任务化 | MP-HOME-01 | wp05,wp07 | MemberSummary、PointSummary、Task | 新 UI；任务状态需 API 聚合 |
| F03 | Care UI 组件库 | 全局 | wp04 | 无业务字段 | 新增设计/前端能力 |
| F04 | 隐私遮罩 | 全局 | wp07,wp08,wp19 | mobile、card_no、relation_id 等 | 前端展示 + 服务端最小返回 |
| F05 | 预约/档案/验配师/最近门店入口 | MP-SERVICE、MP-STORE、现有外部页 | wp05,wp08 | APPOINTMENT、HEARING_TEST、STORE | 保留现有入口；不开发新预约链 |
| F06 | 会员码 + 权益展示 | MP-MEMBER-CODE | wp05,wp07 | member_id、card_no、MemberCode、ENTITLEMENT | 新 UI；核销端本期不建 |
| F07 | 我的 | MP-MY-01 | wp05,wp08 | MEMBER、现有订单/产品/商城入口 | 适配；家庭切换不上 |
| F08 | 推荐落地 + 邀请海报 | MP-REFERRAL-01/02、Poster Service | wp06,wp09,wp11 | Invitation、PosterAsset | `NEW_PROJECT` |
| F09 | 多渠道分享 | MP-REFERRAL-02、微信 SDK | wp09 | ShareEvent | `NEW_PROJECT` |
| F10 | 新客落地 + 授权绑定 | MP-REFERRAL-03 | wp09,wp10,wp12 | WECHAT_IDENTITY、MEMBER、CRM_CUSTOMER、REFERRAL_RELATION | 新项目逻辑 + 现有身份映射 |
| F11 | 校核绑定引擎 | Binding Service | wp10 | relation_id、idem_key、protect_until、status | `NEW_PROJECT` |
| F12 | 写入 CRM/SCRM | Integration Adapter | wp12 | crm_relation_id、sync_status、sync_at | Contract 纳入本项目；CRM/SCRM 实现为 `NEW_VENDOR` |
| F13 | 门店辅助补绑定 | MP 门店二维码 + PC Review | wp10,wp14 | assisted_by、store_id、reason_code、audit_id | `NEW_PROJECT` |
| F14 | 邀请进度实时查看 | MP-REFERRAL-04、Progress Aggregator | wp09,wp12 | stage、stage_at、source_event_id、freshness | `NEW_PROJECT + EXISTING events` |
| F15 | 积分读取与到账/扣回 | MP-POINTS、MP-REFERRAL-04、SCRM | wp12 | POINT_TXN、reward_status | Quick Win/SCRM 复用 |
| F16 | 四级会员 + 双积分 | MP-BENEFITS/POINTS、SCRM | wp15 | MEMBER_LEVEL、grade_points、usable_points | `CONFIG_M6` |
| F17 | 转介绍倍率 | SCRM 规则 + Referral Progress | wp15 | multiplier、rule_version | `CONFIG_M6` |
| F18 | 复聪大使迁移 | PC-AMBASSADOR-MIGRATION | wp16,wp18 | migration_batch、source_customer_id、target_member_id、result | `CONFIG_M6` |
| F19 | 权益包与到期提醒 | MP-BENEFITS、SCRM | wp17 | benefit_id、expire_at、reminder_status | `CONFIG_M6`；门店核销端不上 |
| F20 | 品牌/门店双视角看板 | PC-DASHBOARD-HQ/STORE/FUNNEL | wp13 | organization_scope、metric、period、freshness | 新 PC 演示；数据源为埋点 + CRM/SCRM/YS |
| F21 | 临期线索提醒 | PC-EXPIRING-LEADS | wp13 | relation_id、protect_until、days_remaining、owner_store_id | 新 PC 演示 |
| F22 | 绑定管理、行为明细、Excel 导出 | PC-BINDING-*、BEHAVIOR-DETAIL、EXPORT | wp14 | BindingView、BehaviorEvent、ExportJob | 新 PC 演示 |
| F23 | Quick Win 积分结算引擎 | CRM/YS/SCRM | 复用能力 | test/order/return event、POINT_TXN | `EXISTING_CONFIRMED`，不自建 |
| F24 | 用户行为埋点 | 全局 + PC 漏斗 | wp02,wp07-09,wp12-14,wp19 | BehaviorEvent | 前端约 5 MD 已含在 M3 |
| F25 | 我的产品 | MP-PRODUCT-01 | 无新增工作包 | ProductOwnership（待现有 API 映射） | 录屏已存在；复用/回归，不新增 |
| F26 | 寻找门店 | MP-STORE-01 | wp08 | Store | 录屏已存在；复用/适配 |
| F27 | 积分商城 | MP-MALL-01～05 | 无商城重建工作包 | MallProduct/Address/RedemptionOrder（现有商城域） | 录屏已存在；新增明确入口，不新建商城后台 |

## 3. 现有身份与会员字段

| 实体 | 字段 | 业务用途 | 来源候选 | 状态 | 备注 |
|---|---|---|---|---|---|
| WECHAT_IDENTITY | openid | 小程序主体内登录标识 | 微信 | EXISTING_CONFIRMED / TO_MAP | 不进入埋点明文 |
| WECHAT_IDENTITY | unionid | 跨触点统一 | 微信开放平台 | EXISTING_CONFIRMED / TO_MAP | 跨主体能力待确认 |
| WECHAT_IDENTITY | app_type | 小程序/公众号/企微 | 微信 | EXISTING_CONFIRMED / TO_MAP | 来源渠道字段 |
| MEMBER | member_id | SCRM 会员主键 | SCRM | EXISTING_CONFIRMED / TO_MAP | 前端只使用脱敏/Token 化标识 |
| MEMBER | card_no | 会员卡号 | SCRM | EXISTING_CONFIRMED / TO_MAP | 录屏明文；本期展示脱敏 |
| MEMBER | mobile | 授权和跨系统识别 | SCRM/微信授权 | EXISTING_CONFIRMED / TO_MAP | 存储和日志不得明文 |
| MEMBER | register_status | 已注册/仅微信身份 | SCRM 推断 | ASSUMPTION / TO_MAP | 需现有注册接口确认 |
| MEMBER | nickname | 个人中心昵称 | 录屏 | EXISTING_UI_OBSERVED / TO_MAP | 可能来自微信或 SCRM |
| MEMBER | city | 所在城市 | 录屏个人信息 | EXISTING_UI_OBSERVED / TO_MAP | 物理字段待确认 |
| MEMBER | gender | 性别 | 录屏个人信息 | EXISTING_UI_OBSERVED / TO_MAP | 最小必要性需确认 |
| MEMBER | email | 邮箱 | 录屏个人信息 | EXISTING_UI_OBSERVED / TO_MAP | 非转介绍必需字段 |
| MEMBER | birth_date | 出生日期 | 录屏个人信息 | EXISTING_UI_OBSERVED / TO_MAP | 授权后一次填写；隐私边界 |
| CRM_CUSTOMER | crm_customer_id | CRM 客户主键 | 群脉 CRM | EXISTING_CONFIRMED / TO_MAP | 绑定和事件归因 |
| CRM_CUSTOMER | unit_id | CRM 内关联键 | 群脉 CRM | EXISTING_CONFIRMED / TO_MAP | W1 API 文档确认 |
| CRM_CUSTOMER | member_id | CRM↔SCRM 关联 | CRM/SCRM | EXISTING_CONFIRMED / TO_MAP | 不凭手机号自行拼接 |
| IDENTITY_MAP | bind_time | 微信/会员/CRM 映射时间 | SCRM/CRM | ASSUMPTION / TO_MAP | 当前连接机制需确认 |

## 4. 现有服务域字段

### 4.1 寻找门店

| 字段 | 录屏证据 | 状态 | 映射要求 |
|---|---|---|---|
| store_id | 页面需要稳定门店标识 | EXISTING_UI_OBSERVED / TO_MAP | 现有门店 API 主键 |
| store_name | 门店卡片 | EXISTING_UI_OBSERVED / TO_MAP | 必填 |
| province/city/district | 地区选择 | EXISTING_UI_OBSERVED / TO_MAP | 现有行政区字段/编码 |
| address | 门店卡片 | EXISTING_UI_OBSERVED / TO_MAP | 必填 |
| latitude/longitude | 地图和导航 | EXISTING_UI_OBSERVED / TO_MAP | 地图坐标系需确认 |
| distance_km | 距离展示 | DERIVED | 基于用户定位与门店坐标，单位 km |
| phone | 拨打门店 | EXISTING_UI_OBSERVED / TO_MAP | 展示与拨号一致 |
| open_status | “营业中”等状态 | EXISTING_UI_OBSERVED / TO_MAP | 若现有 API 无字段，不新增硬编码 |
| selected | 已打烊/已选择等当前 UI 状态 | UI_STATE | 不落 Master |
| search_keyword | 门店搜索 | UI_STATE / BehaviorEvent | 不存敏感信息 |

### 4.2 我的产品

录屏只证明入口、在保/过保 Tab 和空状态，不能证明下面所有业务字段存在。

| 字段 | 用途 | 状态 | 本期裁决 |
|---|---|---|---|
| product_ownership_id | 产品归属主键 | TO_MAP | 从现有产品 API 获取，不新建 |
| member_id | 会员关联 | TO_MAP | 映射 SCRM/CRM 会员键 |
| product_name/model | 产品展示 | EXISTING_UI_OBSERVED / TO_MAP | 有数据时显示 |
| serial_no | 产品唯一标识 | ASSUMPTION / TO_MAP | 不在录屏展示，不默认承诺 |
| warranty_status | 在保/过保 | EXISTING_UI_OBSERVED / TO_MAP | 当前 Tab 的核心字段 |
| warranty_start/end | 保修期 | ASSUMPTION / TO_MAP | 仅接口存在才显示 |
| purchase_date/order_id | 购买事实 | ASSUMPTION / TO_MAP | 可能来自 YS；本期不扩展 |

### 4.3 门店/400 服务兜底

本期不建设预约、排班、时段、容量、改期或取消链。首页保养提醒和不在本期的服务诉求统一进入寻找门店、门店电话或 400；IT 需提供 `national_hotline_display/dialable`、服务时间、门店号码与不可用兜底。个人中心如保留录屏可见的历史“我的预约”，仅映射现有 `appt_id/member_id/status` 只读能力，不扩展预约字段。

### 4.4 听力测试与档案

录屏证明听力评估入口存在。正式实现需映射 `questionnaire_id/version`、`question_id`、`option_code`、`assessment_id`、`score/result_code`、`consent_version`、`hearing_record_id`；题库、评分、隐私、结果保存及听力档案关系均由 IT/业务确认，原型规则不构成医学诊断。

## 5. 现有积分商城字段

以下字段来自录屏，是当前商城域的复用契约候选，不纳入本项目新业务库。

### 5.1 商品与库存

| 字段 | 录屏用途 | 状态 |
|---|---|---|
| mall_product_id/sku_id | 商品/规格稳定标识 | EXISTING_UI_OBSERVED / TO_MAP |
| product_type | 实物商品/虚拟商品 | EXISTING_UI_OBSERVED / TO_MAP |
| product_name | 列表/详情 | EXISTING_UI_OBSERVED / TO_MAP |
| image_url | 商品图片 | EXISTING_UI_OBSERVED / TO_MAP |
| points_price | 兑换积分 | EXISTING_UI_OBSERVED / TO_MAP |
| stock_qty/stock_status | 库存/可兑换 | EXISTING_UI_OBSERVED / TO_MAP |
| sales_count | 销量 | EXISTING_UI_OBSERVED / TO_MAP |
| redemption_count | 兑换次数排序 | EXISTING_UI_OBSERVED / TO_MAP |
| sort_mode | 积分值/兑换次数/最新 | UI_STATE |
| search_keyword | 商品搜索 | UI_STATE / BehaviorEvent |
| rule_url/rule_version | 规则说明 | EXISTING_UI_OBSERVED / TO_MAP |

### 5.2 地址

| 字段 | 状态 | 备注 |
|---|---|---|
| address_id | EXISTING_UI_OBSERVED / TO_MAP | 现有商城地址主键 |
| consignee_name | EXISTING_UI_OBSERVED / TO_MAP | 收货人姓名 |
| consignee_mobile | EXISTING_UI_OBSERVED / TO_MAP | 敏感字段，展示脱敏 |
| province/city/district | EXISTING_UI_OBSERVED / TO_MAP | 三级地区 |
| detail_address | EXISTING_UI_OBSERVED / TO_MAP | 详细地址 |
| is_default | EXISTING_UI_OBSERVED / TO_MAP | 默认地址 |

### 5.3 兑换订单

| 字段 | 状态 | 录屏用途 |
|---|---|---|
| redemption_order_id | EXISTING_UI_OBSERVED / TO_MAP | 订单主键 |
| member_id | TO_MAP | 当前会员 |
| product_id/sku_id | TO_MAP | 商品与规格 |
| quantity | EXISTING_UI_OBSERVED / TO_MAP | 兑换数量 |
| points_total | EXISTING_UI_OBSERVED / TO_MAP | 订单积分合计 |
| points_before/after | EXISTING_UI_OBSERVED / TO_MAP | 确认弹窗扣除和剩余积分 |
| address_snapshot | EXISTING_UI_OBSERVED / TO_MAP | 下单时地址快照 |
| order_status | EXISTING_UI_OBSERVED / TO_MAP | 待支付/待发货/待收货/已完成/售后 |
| created_at | TO_MAP | 下单时间 |
| customer_service_entry | EXISTING_UI_OBSERVED | 客服入口 |

商城本期动作：从 MP-POINTS、MP-BENEFITS、MP-MY 保证入口可达，并在 Clickable 中按录屏模拟；不要求项目侧新建上述物理字段。

## 6. 转介绍新增字段

### 6.1 Invitation（项目侧）

| 字段 | 类型 | 生成/来源 | 用途 |
|---|---|---|---|
| invite_id | NEW_PROJECT PK | Invitation Service | 前端、进度、PC 统一标识 |
| referrer_member_id | EXISTING mapping FK | SCRM Token/身份上下文 | 推荐人关联 |
| referral_code | NEW_PROJECT unique | 服务端生成 | 邀请码兜底 |
| mini_program_path | NEW_PROJECT | 服务端生成 | 微信落地路径 |
| qr_code_url | NEW_PROJECT | 小程序码服务 | 海报合成 |
| poster_url | NEW_PROJECT | Poster Service | 分享海报 |
| template_id | NEW_PROJECT/config | 活动模板 | 视觉与活动版本 |
| campaign_id | NEW_PROJECT/config | 活动配置 | 漏斗归因 |
| source_channel | NEW_PROJECT | 前端最小参数 | 渠道归因 |
| created_at/expires_at | NEW_PROJECT | 服务端 | 时效和临期 |
| invite_status | NEW_PROJECT | 状态机 | CREATED/SHARED/VIEWED/EXPIRED |

### 6.2 Referral Relation（核心新增实体）

| 字段 | 类型 | Master/实现 | 说明 |
|---|---|---|---|
| relation_id | NEW_PROJECT PK | 项目侧或 CRM 扩展对象 | 全链路关联键 |
| invite_id | NEW_PROJECT FK | 项目侧 | 关联邀请 |
| referrer_id | NEW_VENDOR/PROJECT FK | CRM/SCRM 映射 | 推荐人会员 ID |
| referee_id | NEW_VENDOR/PROJECT FK | CRM/SCRM 映射 | 被推荐人会员 ID；绑定后生成/映射 |
| referee_crm_customer_id | TO_MAP | CRM | 新客 CRM 客户 ID |
| idem_key | NEW_PROJECT | Binding Service | 防止重复提交；不直接使用明文手机号 |
| bound_at | NEW_PROJECT | Binding Service | 建立时间 |
| protect_until | NEW_PROJECT/ASSUMPTION | 90 天规则 | 起算/撤销规则需冻结 |
| relation_status | NEW_PROJECT | 状态机 | ACTIVE/INVALID/EXCEPTION/CLOSED |
| eligibility_result | NEW_PROJECT | Binding Service | ELIGIBLE/EXISTING/PROTECTED/INVALID |
| failure_reason | NEW_PROJECT | 错误字典 | 可解释异常 |
| crm_relation_id | NEW_VENDOR | CRM 写入返回 | 路径 A 时 CRM 事实标识 |
| crm_write_status | NEW_PROJECT | Integration Adapter | PENDING/SUCCESS/FAILED |
| scrm_sync_status | NEW_PROJECT | Integration Adapter | PENDING/SUCCESS/FAILED |
| owner_store_id | TO_MAP/NEW_VENDOR | CRM 归属 | 门店范围和 PC 展示 |
| created_by/channel | NEW_PROJECT | USER/STORE_ASSIST | 区分用户绑定和门店补绑 |
| audit_id | NEW_PROJECT FK | AuditLog | 写操作证据 |

### 6.3 Consent 与身份校核

| 字段 | 类型 | 说明 |
|---|---|---|
| consent_status | NEW_PROJECT | GRANTED/DENIED/REVOKED |
| consent_version | NEW_PROJECT/config | 隐私文案版本 |
| consent_at | NEW_PROJECT | 授权时间 |
| phone_authorization_token | 微信临时凭证 | 后端换取手机号；不可进入日志/埋点 |
| identity_match_result | NEW_PROJECT | OpenID/UnionID/member/CRM 映射结果 |
| register_status | EXISTING/TO_MAP | 新客是否已有会员 |

## 7. 进度事件与前后端连接

### 7.1 Progress Event

| 字段 | 来源 | 类型 | 前端/PC 展示 |
|---|---|---|---|
| progress_event_id | 项目侧 | NEW_PROJECT PK | 事件时间线标识 |
| relation_id | 绑定服务 | NEW_PROJECT FK | 所有进度查询主键 |
| stage | 聚合器 | DERIVED | VIEWED/AUTHORIZED/BOUND/ARRIVED/TESTED/PURCHASED/REWARDED/CLAWED_BACK |
| stage_status | 聚合器 | DERIVED | PENDING/SUCCESS/FAILED/DELAYED |
| occurred_at | 源系统事件 | TO_MAP | 实际业务时间 |
| received_at | 项目侧 | NEW_PROJECT | 接收时间 |
| source_system | CRM/YS/SCRM | EXISTING/TO_MAP | 事件来源 |
| source_event_id | 源系统 | EXISTING/TO_MAP | 幂等去重 |
| freshness_status | 聚合器 | DERIVED | FRESH/STALE/UNKNOWN |
| error_code | Adapter | NEW_PROJECT | 失败定位 |
| trace_id | 项目侧 | NEW_PROJECT | 跨系统追踪，不含 PII |

### 7.2 已有业务事件

| 事件 | 字段 | 来源 | 状态 |
|---|---|---|---|
| 到店 | arrival_event_id、member_id、store_id、arrival_time | CRM/门店系统（待确认） | ASSUMPTION / TO_MAP；不得用前端点击代替事实事件 |
| 测听 | test_id、member_id、has_loss、test_time | CRM | EXISTING_CONFIRMED / TO_MAP |
| 购机/取机/退机 | order_id、member_key、event、event_time | YS | EXISTING_CONFIRMED / TO_MAP |
| 积分发放/扣回 | txn_id、member_id、event_type、usable_delta、timeliness | SCRM/Quick Win | EXISTING_CONFIRMED / TO_MAP |
| 定级积分变化 | grade_delta | SCRM | CONFIG_M6 |

### 7.3 前端如何看进度

小程序不直接分别查询 CRM、SCRM 和 YS，而是调用 Progress Aggregator：

`GET /v1/referrals/{relation_id}/progress`

返回最小字段：

- relation_id
- current_stage
- relation_status
- stages[]：stage、status、occurred_at、display_message
- reward：status、points（若获授权展示）、txn_id、credited_at
- protection：protect_until、days_remaining
- freshness：last_updated_at、stale_sources[]
- next_action

PC 后台读取同一 `relation_id` 和同一 Progress View，只增加源事件 ID、系统、错误、Owner 和 AuditLog。这样前端与后台不会各算一套进度。

## 8. 行为埋点字段

报价已定义以下事件：`mini_program_open`、`home_task_view`、`home_task_click`、`service_entry_click`、`referral_landing_view`、`referral_invite_generate`、`referral_share`、`referral_accept_click`、`referral_bind_result`、`referral_progress_view`、`membership_view`、`benefit_action_click`、`store_contact_click`、`journey_error`。

通用最小字段：

- event_id
- event_name
- occurred_at
- anonymous_id 或 member_id_hash
- session_id
- page_id
- source_page/source_channel
- campaign_id（适用时）
- referral_code_hash/relation_id_hash（适用时）
- result/error_code/trace_id（适用时）

禁止字段：明文手机号、会员卡号、地址、听力档案、商品收货人信息。

## 9. PC 看板与导出字段

| 字段 | 类型 | 计算/来源 |
|---|---|---|
| view_scope | DERIVED | BRAND/STORE，由权限上下文返回 |
| organization_id/store_id | TO_MAP | SCRM/CRM 组织与门店 |
| period_start/end | 查询参数 | 报表周期 |
| invitation_count | DERIVED | invite_id 去重 |
| share_count/rate | DERIVED | referral_share / invitation_count |
| landing_count | DERIVED | referral_landing_view |
| authorization_count/rate | DERIVED | accept/consent 事件 |
| binding_count/rate | DERIVED | relation BOUND |
| tested_count/rate | DERIVED | CRM HEARING_TEST |
| purchased_count/rate | DERIVED | YS purchase/take event |
| rewarded_count/rate | DERIVED | SCRM POINT_TXN |
| expiring_lead_count | DERIVED | protect_until - today ≤ 冻结阈值 |
| data_freshness | DERIVED | 各源 last_updated_at |
| metric_definition_version | NEW_PROJECT/config | 指标口径版本 |
| export_job_id/status/url/expires_at | NEW_PROJECT | 按需 Excel 导出；无自动推送 |

## 10. M6 条件字段

| 实体/字段 | 状态 | 启用前提 |
|---|---|---|
| POINT_ACCOUNT.grade_points | CONFIG_M6 | SCRM 支持双账户并完成字段确认 |
| POINT_TXN.grade_delta | CONFIG_M6 | 同上；退机/滚动窗口口径冻结 |
| MEMBER_LEVEL.level | CONFIG_M6 | 四级命名和门槛冻结 |
| MEMBER_LEVEL.multiplier | CONFIG_M6 | 倍率规则冻结 |
| ENTITLEMENT.expire_at/reminder_status | CONFIG_M6 | 订阅消息授权和模板确认 |
| MigrationBatch/Record | CONFIG_M6 | 客户提供 90+ 名单与 CRM→SCRM 映射键 |

若 M6 前提不成立，Clickable 通过 `M6_DISABLED` 场景显示“能力未启用/字段待确认”，不能展示伪造生产等级结果。

## 11. G1 字段确认需要的最小证据

不要求 Jason 在 Presales 阶段填写完整物理模型，只需提供或确认：

1. 每个实体的系统 Owner 和事实源。
2. 会员、CRM 客户、YS 订单、门店的稳定关联键。
3. 关键 API 样例：会员身份、门店、产品、预约、积分、测听、订单、积分流水。
4. CRM 能否保存结构化 `REFERRAL_RELATION`；若不能，采用项目侧关系 Master + CRM 归因字段的路径 B。
5. CRM/SCRM/YS 是否提供业务事件 ID 和事件时间，支持幂等。
6. SCRM 是否支持 M6 双积分/多等级/倍率配置。
7. 现有商城仅需确认入口 URL/页面路径和返回行为，不要求重建字段。

## 12. 当前待确认字段包

- `ID-PACK`：OpenID/UnionID/member_id/crm_customer_id 的真实映射方式。
- `STORE-PACK`：store_id、组织层级、门店坐标与电话 API。
- `PRODUCT-PACK`：现有产品 API、在保/过保字段及空状态规则。
- `REFERRAL-PACK`：CRM 路径 A 或项目侧路径 B、保护期起算/撤销。
- `CRM-EVENT-PACK`：测听/到店事件 ID、时间和会员关联。
- `YS-EVENT-PACK`：购机/取机/退机事件 ID、时间和会员关联。
- `POINT-PACK`：Quick Win/SCRM 流水字段和扣回关联。
- `ORG-PERMISSION-PACK`：品牌/门店角色、组织范围和导出权限。
- `M6-PACK`：双积分、多等级、倍率和迁移映射。
