# Amplifon Phase 1 — IT 接口、字段与证据提供清单

版本：V1.0 · 发给 Amplifon IT / Jason 的 High-level Pre-sales 清单  
目标：用最少但可验证的材料完成设计、报价与接口边界，不要求 IT 在售前阶段填完整技术方案或组织 Workshop。

## 1. IT 提供方式

每个域请尽可能提供现有接口文档或一份脱敏样例。最低信息为：

`确认结论｜接口 Owner｜事实源（SoT）｜鉴权｜请求字段｜响应字段｜枚举/规则｜错误码｜刷新 SLA｜脱敏样例｜是否需群脉改造｜验收证据`

如果暂时无法提供字段表，请至少提供：现有页面调用的接口名/URL pattern、脱敏 response、系统 Owner、数据刷新频率。NTT DATA 将基于样例完成映射，不要求售前阶段确认数据库表结构。

## 2. 状态标签

| 标签 | 含义 |
|---|---|
| `UI_OBSERVED` | 只在录屏看到，不能证明接口或物理字段存在 |
| `EXISTING_CONFIRMED` | 概念数据模型或客户材料确认存在 |
| `TO_MAP` | 需要 IT 用现有接口/字段映射 |
| `NEW_PROJECT` | NTT 项目侧新增 |
| `NEW_VENDOR` | 群脉 CRM/SCRM 侧扩展，客户直签另计 |
| `CONFIG` | 业务可配置，不应硬编码 |
| `OUT_OF_SCOPE` | 本期不开发，仅保留现有入口或边界 |

## 3. 录屏后现有能力：接口及字段归属

### 3.1 身份与会员

| 页面字段 | 建议接口字段 | 当前判断 | 建议事实源 | IT需要提供 |
|---|---|---|---|---|
| 微信昵称 | `wechat_nickname` | `TO_MAP` | 微信授权/群脉身份映射 | 授权范围、更新规则、脱敏样例 |
| 会员姓名 | `member_name` | `EXISTING_CONFIRMED/TO_MAP` | CRM/SCRM | 是否实名、可见角色、脱敏规则 |
| 前端显示名 | `display_name`、`display_name_source` | `NEW_PROJECT/DERIVED` | 聚合层 | 昵称缺失/撤权时的 fallback |
| OpenID/UnionID | `openid`、`unionid` | `EXISTING_CONFIRMED` | 腾讯微信 | appid 范围、unionid 可用条件、绑定样例 |
| 会员ID/卡号 | `member_id`、`card_no` | `EXISTING_CONFIRMED` | SCRM | 主键规则、状态、CRM映射 |
| 手机号 | `mobile_masked`，服务端使用受控明文 | `TO_MAP` | SCRM/CRM | 获取/换绑/注销与日志脱敏规则 |

建议接口：`GET /member/profile`。接口 Owner、事实源、鉴权、请求字段、响应字段、错误码、刷新 SLA、样例、验收证据均请确认。

### 3.2 会员等级

| 字段 | 状态 | 说明 |
|---|---|---|
| `level_code` | `TO_MAP/CONFIG` | 稳定代码，前端逻辑键 |
| `level_display_name` | `TO_MAP/CONFIG` | 中文展示名，可调整 |
| `reward_multiplier` | `CONFIG` | 后端计算使用，带规则版本 |
| `level_valid_from/to` | `TO_MAP` | 有效期 |
| `upgrade_gap` | `DERIVED` | 升级差值，公式需确认 |
| `rule_version` | `CONFIG` | 审计和历史重算 |

建议接口：`GET /member/level`、`GET /membership/level-rules`。请提供四等级真实代码、展示名、倍率/门槛、保级逻辑、历史规则处理。

### 3.3 我的产品

录屏证明现有“我的产品”入口及在保/过保页签存在，但没有证明字段归属。

| 建议字段 | 当前判断 | IT需要提供 |
|---|---|---|
| `product_instance_id`、`product_model_display_name` | `UI_OBSERVED/TO_MAP` | 脱敏产品样例与主键 |
| `warranty_status`、`warranty_start_at/to` | `UI_OBSERVED/TO_MAP` | 在保/过保枚举与日期口径 |
| `fitting_store_id`、`fitter_display_name` | `TO_MAP` | 门店/验配师映射和可见性 |
| `service_status`、`last_service_at` | `TO_MAP` | 服务状态来源 |

建议接口：`GET /member/products`。Phase 1 复用现有接口，不建设新的产品后台。

### 3.4 寻找门店

| 建议字段 | 当前判断 | IT需要提供 |
|---|---|---|
| `store_id`、`store_display_name` | `UI_OBSERVED/TO_MAP` | 门店稳定ID、名称 |
| `province_code/city_code/district_code` | `UI_OBSERVED/TO_MAP` | 行政区代码表 |
| `address_display`、`longitude/latitude` | `UI_OBSERVED/TO_MAP` | 地图坐标系和脱敏策略 |
| `phone_display/phone_dialable` | `UI_OBSERVED/TO_MAP` | 展示/拨打号码是否分离 |
| `business_hours`、`service_tags` | `TO_MAP` | 可选字段和枚举 |
| `distance_meters` | `DERIVED` | 定位授权与计算方 |

建议接口：`GET /stores?region&keyword&lat&lng`、`GET /stores/{store_id}`。请提供接口 Owner、事实源、鉴权、错误码、刷新 SLA、样例和验收证据。

### 3.5 积分商城

商城为录屏现有能力，本期复刻点击链，不新建商城后台。

| 域 | 建议字段 | IT需要提供 |
|---|---|---|
| 商品 | `sku_id`、`product_display_name`、`image_url`、`points_price`、`inventory_status`、`sales_count` | 现有商城接口/供应商、字段样例 |
| 搜索筛选 | `keyword`、`product_type`、`sort_code` | 实体/虚拟分类与排序枚举 |
| 地址 | `address_id`、`recipient_name`、`mobile_masked`、`province/city/district`、`address_detail`、`is_default` | PII权限、修改/删除规则 |
| 兑换单 | `redemption_order_id`、`quantity`、`points_total`、`balance_before/after`、`order_status` | 下单幂等、库存/积分一致性、错误码 |

建议接口：`GET /mall/catalog`、`GET /mall/products/{sku_id}`、`GET/POST /member/addresses`、`POST /mall/redemptions`。若仍由现有小程序/第三方直接承接，只需提供跳转方式与返回边界。

### 3.6 门店/400 服务兜底与个人中心现有能力

| 建议字段 | 状态 | IT需要提供 |
|---|---|---|
| `national_hotline_display/dialable` | `TO_MAP/CONFIG` | 400 展示号、拨打号、服务时间和不可用兜底 |
| `store_contact_policy` | `CONFIG` | 服务诉求进入门店列表、门店详情或直接拨号的规则 |
| `order_status/count` | `UI_OBSERVED/TO_MAP` | 待支付/待发货/待收货/已完成/售后接口和枚举 |
| `coupon_count/status` | `UI_OBSERVED/TO_MAP` | 优惠券接口、有效期、空态与错误码 |
| `appt_id/status` | `UI_OBSERVED/TO_MAP` | 个人中心如需只读展示历史“我的预约”，提供脱敏样例与既有跳转；不新增预约链 |

新的预约、排班、改期、取消和预约后台为 `OUT_OF_SCOPE`；服务诉求统一引导门店或 400，本清单不要求预约新接口。

### 3.7 听力测试与听力档案

| 建议字段 | 当前判断 | IT需要提供 |
|---|---|---|
| `questionnaire_id/version`、`question_id`、`option_code` | `UI_OBSERVED/TO_MAP` | 现有题库、版本、生效范围与多语言规则 |
| `assessment_id`、`member_id`、`completed_at` | `TO_MAP` | 结果主键、身份映射、保存/撤回规则 |
| `score/result_code/result_display` | `TO_MAP/DERIVED` | 评分公式、展示文案与非诊断免责声明 |
| `consent_version`、`consented_at` | `TO_MAP` | 同意文本、隐私保留期与听力健康数据权限 |
| `hearing_record_id` | `TO_MAP` | 测试结果与“听力档案”的映射、可见范围和更新 SLA |

建议接口：`GET /hearing-assessments/questionnaire`、`POST /hearing-assessments`、`GET /member/hearing-records`。如果现有能力由 H5/第三方承接，请提供既有跳转协议、回跳地址、身份透传和结果回写边界。

## 4. 转介绍新增接口与字段

### 4.1 邀请与分享

| 接口 | 核心字段 | Owner建议 | 状态 |
|---|---|---|---|
| `POST /referrals/invitations` | `invitation_id`、`referrer_member_id`、`campaign_id`、`referral_code`、`mini_program_path`、`qr_code_url`、`poster_url`、`expires_at` | NTT服务；规则由业务/SCRM | `NEW_PROJECT` |
| `POST /referrals/share-events` | `share_event_id`、`invitation_id`、`channel`、`occurred_at`、`result`、`trace_id` | NTT服务 | `NEW_PROJECT` |

`channel` 最小枚举：`WECHAT_FRIEND`、`MOMENTS_POSTER`、`SAVE_ALBUM`、`COPY_CODE`。微信接口 Owner、鉴权、生成限制、失败码、相册权限和分享回调能力需 IT 确认。

### 4.2 资格、绑定与保护期

| 字段 | 状态 | 说明 |
|---|---|---|
| `relation_id`、`invitation_id` | `NEW_PROJECT` | 全链路键 |
| `referrer_member_id`、`referee_member_id` | `TO_MAP/NEW_VENDOR` | 绑定双方 |
| `idem_key` | `NEW_PROJECT` | 防重复写入，不用明文手机号 |
| `eligibility_result/reason_code` | `NEW_PROJECT/CONFIG` | 可解释校核结果 |
| `protect_from/until`、`protection_rule_version` | `NEW_PROJECT/CONFIG` | 保护期与版本 |
| `crm_relation_id`、`crm_sync_status` | `NEW_VENDOR/NEW_PROJECT` | 群脉写入结果 |
| `audit_id`、`trace_id` | `NEW_PROJECT` | 审计与追踪 |

接口：`POST /referrals/eligibility-checks`、`POST /referrals/bindings`、`GET /referrals/{relation_id}`。请群脉/IT确认现有客户识别、重复关系、保护期冲突、撤销和人工补绑字段。

### 4.3 到店事件

| 字段 | 状态 | 说明 |
|---|---|---|
| `arrival_event_id` | `TO_MAP` | 源系统唯一事件ID |
| `member_id`、`store_id` | `TO_MAP` | 与 relation 映射 |
| `arrival_time` | `TO_MAP` | 实际业务时间 |
| `arrival_type/status` | `TO_MAP` | 自然到店/活动/人工确认等枚举待确认 |
| `source_event_id`、`source_system`、`trace_id` | `TO_MAP/NEW_PROJECT` | 幂等与追踪 |

需要 IT 确认到店事实源是 CRM、门店系统还是其他系统；若无可靠事件，前端不得用点击行为推断 ARRIVED。

### 4.4 测听事件

接口/事件：CRM `HEARING_TEST`。最低字段：`test_id`、`member_id`、`store_id`、`test_time`、`has_loss`、`test_status`、`source_event_id`、`updated_at`。请确认撤销/更正事件、T+1读取方式、历史补数和重复事件规则。

### 4.5 购机与退机

接口/事件：YS order event。最低字段：`order_id`、`member_key`、`store_id`、`product_tier_code`、`event`、`event_time`、`source_event_id`、`original_order_id`。`event` 至少需要区分取机/完成/退机/撤销；请提供事件顺序、重放、晚到和跨日处理规则。

### 4.6 积分账户与流水

接口：`GET /points/accounts`、`GET /points/ledger`、积分结算/扣回命令或事件。

最低字段：`account_id`、`member_id`、`usable_points`、`grade_points`、`txn_id`、`event_type`、`usable_delta`、`grade_delta`、`balance_after`、`rule_version`、`relation_id`、`source_event_id`、`occurred_at`、`posted_at`、`status`、`failure_reason`、`trace_id`。

需确认接口 Owner、事实源、鉴权、请求字段、响应字段、错误码、刷新 SLA、样例、验收证据，以及“测试奖励/购机奖励/退机扣回”的幂等和对账机制。

## 5. 组织树与权限

接口：`GET /organizations/context`、`GET /organizations/{node_id}/children`。

字段：`role_code`、`view_scope`、`node_id`、`parent_node_id`、`level`、`display_name`、`allowed_actions`、`permitted_child_ids`、`effective_from/to`。层级为 GLOBAL→REGION→AREA→CITY→STORE；总部只能逐级下钻，门店锁定叶子节点。请提供测试账号、角色矩阵、越权错误码和审计样例。

## 6. 埋点与统计

### 6.1 客户端/服务端事件

最低事件：`mini_program_open`、`home_task_view/click`、`service_entry_click`、`referral_landing_view`、`referral_invite_generate`、`referral_share`、`referral_accept_click`、`referral_bind_result`、`referral_progress_view`、`membership_view`、`benefit_action_click`、`store_contact_click`、`journey_error`，以及服务端 `ARRIVED/TESTED/PURCHASED/REWARDED/CLAWED_BACK`。

通用字段：`event_id`、`event_name`、`occurred_at`、`received_at`、`anonymous_id/member_id_hash`、`session_id`、`page_id`、`campaign_id`、`channel`、`relation_id_hash`、`result`、`error_code`、`source_system`、`source_event_id`、`trace_id`、`schema_version`。禁止发送明文手机号、姓名、地址、听力结果和卡号。

### 6.2 IT需确认的统计口径

- 邀请人数按 `invitation_id` 去重；分享次数按 `share_event_id` 计数。
- 漏斗：邀请→落地→授权→绑定→到店→测听→购机→奖励。
- 每步的分母、去重键、事件时间、晚到重算窗口、数据新鲜度、退款/撤销处理。
- 统计接口 Owner、事实源、鉴权、请求字段、响应字段、错误码、刷新 SLA、样例和验收证据。

### 6.3 PC 后台完整模块所需接口与字段

| 页面 / operation | 最低字段 | IT 需提供的证据 |
|---|---|---|
| 会员与等级 / `getMembers` | `member_id`、`member_name_masked`、`wechat_nickname`、`display_name_source`、`level_code`、`level_display_name`、`usable_points`、`service_store_id`、`status` | 脱敏会员样例、等级代码表、昵称授权/撤回规则、查询权限 |
| 复聪大使迁移 / `getAmbassadorMigration` | `migration_id`、`legacy_ambassador_id`、`target_member_id`、`mapping_status`、`benefit_snapshot_before/after`、`store_id`、`reason_code`、`reviewer`、`updated_at` | 历史 ID 样例、匹配/冲突规则、回滚/重跑策略、审计样例 |
| 积分与奖励对账 / `getRewardReconciliation` | `relation_id`、`source_event_id`、`txn_id`、`rule_version`、`expected_amount`、`actual_amount`、`balance_after`、`difference_reason`、`status` | CRM/YS/SCRM 同一条业务的三方脱敏证据与时效 |
| 报告中心 / `getReports` | `report_id`、`scope_node_id`、`period`、`definition_version`、`status`、`generated_at`、`download_url`、`expires_at` | 报表格式/字段、生成 SLA、下载权限、文件有效期与审计 |
| 规则配置 / `getRuleVersions` | `rule_version`、`rule_type`、`conditions`、`reward_formula`、`effective_from/to`、`status`、`approver`、`published_at` | 生效/回滚流程、审批角色、历史重算和灰度策略 |

以上五个 PC 页面在本期为可交互演示。若现有后台已有等价接口，优先映射；若没有，IT 只需在售前确认“现有可映射 / 需要群脉改造 / NTT 新增 / 暂不建设”及大致依赖，不要求提供数据库表结构。

## 7. 安全、测试与交付证据

IT 最小提供包：

1. 各域 API 或脱敏 response 样例。
2. 鉴权方式、测试 host、测试账号/角色和 IP/证书要求。
3. 字段表、枚举、错误码、PII分级与日志脱敏规范。
4. CRM/SCRM/YS/积分/微信的接口 Owner 与联系人。
5. 请求频控、超时、SLA、重试、幂等和回放规则。
6. 组织树与权限样例；总部/门店至少各一个测试身份。
7. 到店、测听、购机、退机、积分发放/扣回各一条脱敏事件样例。
8. SIT 验收证据：request/response、源事件、目标记录、积分流水、审计日志和前端最终状态可通过 `relation_id/trace_id` 串联。

不要求售前阶段给数据库 DDL，也不要求 IT 组织 60–90 分钟 Workshop；若材料暂不完整，可按上述优先级分批提供。
