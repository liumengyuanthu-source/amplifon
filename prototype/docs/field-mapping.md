# Phase 1 字段级数据字典与现状映射

`Existing retained` 表示原型保留现有业务域入口，不表示该字段已经获得可调用接口。`New` 仅指 Phase 1 需要新增的业务契约；所有 SoT 和 Owner 未确认时均写为 `Amplifon IT 确认 Owner`。本表中的 API direction 是客户端所需的读取/写入方向，不是已批准的物理 URL。

| Domain | UI label | Canonical field | Screen / use case | API direction | Owner | Source / SoT | Availability | Current field | New field | PII / masking | Validation | Failure / fallback |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 微信昵称 | `wechat_nickname` | MP-HOME-01、R2、R3 | read identity context | Amplifon IT 确认 Owner | 微信授权/CRM 关系待确认 | mock only | `identity.wechatNickname` | Existing retained mapping | PII，显示经同意昵称；不可作主键 | 字符长度、同意状态、空值 fallback | 用“您好”或合规 fallback；不绑定/结算 |
| identity | CRM 客户姓名 | `crm_customer_name` | 后端核对；不在分享 UI 直接展示 | read restricted profile | Amplifon IT 确认 Owner | CRM/群脉待确认 | integration required | `identity.crmCustomerName` | Existing retained mapping | 高敏感，前端默认不展示/仅服务端按角色脱敏 | 会员 ID 与授权范围 | 权限拒绝则不返回、不回退昵称 |
| identity | 页面称呼 | `display_salutation` | MP-HOME-01、MP-MY-01、R2/R3 | derived read | Amplifon IT 确认 Owner | 后端展示策略待确认 | local derived | `identity.displaySalutation` | Derived display field | PII，最小展示 | mode=MEMBER/INVITEE/访客的展示策略 | 缺失时回退合规昵称；不写 CRM |
| identity | 绑定状态 | `binding_status` | R3、会员私有模块 | read/write result | Amplifon IT 确认 Owner | CRM/SCRM/群脉待确认 | mock only | `identity.bindingStatus` | New Phase 1 contract | 非直接 PII | `UNBOUND/PENDING_VERIFICATION/BOUND` | 未确认或冲突时保留输入、联系门店 |
| identity | 推荐人会员 ID | `referral_inviter_id` | R3、R4、PC | read/write referral relation | Amplifon IT 确认 Owner | SCRM/CRM 待确认 | mock only | `identity.referralInviterId` | New Phase 1 contract | 关联标识，前端不对受邀人展示完整资料 | 必须是已授权 referral/member 关系 | 不可用则不能绑定，展示人工核对 |
| identity | 会员 ID | `member_id` | 会员、积分、推荐人 | read authorization | Amplifon IT 确认 Owner | CRM/群脉待确认 | mock only | `member.memberId` | Existing retained mapping | 个人标识，不显示 | 服务端 token→member mapping | 未认证则返回匿名/禁止私有模块 |
| membership | 等级代码/名称 | `tier_code` / `tier_label` | 首页、我的、权益 | read member summary | Amplifon IT 确认 Owner | CRM/权益待确认 | mock only | `member.tierCode` / `tierLabel` | Existing retained mapping | 非直接 PII | 代码、展示名、奖励倍率分离 | 空值显示待验证，不猜测等级 |
| points | 可用/待到账积分 | `available_balance` / `pending_amount` | MP-POINTS-01、商城、我的 | read ledger | Amplifon IT 确认 Owner | 现有积分域待确认 | local demo | `points.availableBalance` / `pendingAmount` | Existing retained mapping | 财务/会员数据 | 非负、货币/积分精度、as-of | stale/error 显示更新时间/不可兑换 |
| points | 积分流水 | `transaction_id`、`transaction_type`、`points_amount` | 积分、PC rewards | read ledger / write redemption result | Amplifon IT 确认 Owner | 现有积分账本待确认 | local demo | `points.transactions[]` | Existing retained mapping | 财务关联数据 | 唯一 ID、不可重复、类型枚举 | 账本失败不显示伪造成功；人工对账 |
| mall | 商品/库存 | `sku_id`、`stock_status`、`points_price` | MP-MALL-01/PRODUCT/CONFIRM | read catalog; validate then write | Amplifon IT 确认 Owner | 现有商城域待确认 | local demo | `mall.catalog[sku]` | Existing retained mapping | 非 PII | SKU 存在、库存可用、价格快照 | 不可用/变价要求刷新商品 |
| mall | 收货地址 | `address_id`、`recipient_masked`、`phone_masked`、`address_masked` | MP-MALL-ADDRESS/CONFIRM | read/upsert address | Amplifon IT 确认 Owner | 现有商城/会员域待确认 | local demo | `mall.addresses` / `mall.addressId` | Existing retained mapping | 高敏感，必须脱敏，禁止前端长期缓存全量 | 地址归属、必填、访问者=会员 | 无地址不能确认；提供联系门店 |
| mall | 兑换订单 | `order_id`、`qty`、`redemption_status` | MP-MALL-CONFIRM | write, idempotent | Amplifon IT 确认 Owner | 现有商城/积分域待确认 | local demo | `mall.orders[]` | Existing retained mapping | 交易数据 | `Idempotency-Key`、余额/库存/地址原子校验 | 超时使用同一键查询；不得再次扣分 |
| product | 助听器/保修 | `product_id`、`serial_number_masked`、`warranty_status` | MP-PRODUCTS/DETAIL | read product | Amplifon IT 确认 Owner | 现有产品域待确认 | UI observed | 页面示例文本 | Existing retained mapping | 序列号需脱敏 | member ownership、有效产品 ID | 无记录显示空态/联系门店 |
| store | 门店/服务门店 | `store_id`、`store_name`、`city_code` | MP-STORES/DETAIL、服务 | read stores; write intent only | Amplifon IT 确认 Owner | 现有门店主数据待确认 | local intent | `data-store-id` / `storeId` | Existing retained mapping | 地点/服务关联数据 | 授权城市、有效营业状态 | 不可用时联系门店；不创建预约 |
| hearing | 听测记录摘要 | `hearing_test_id`、`result_status` | MP-HEARING-TEST-01、我的 | read existing result | Amplifon IT 确认 Owner | 现有听测域待确认 | local demo | 页面步骤状态 | Existing retained mapping | 健康相关敏感数据 | 授权、题库版本、结果版本 | 不保存演示结果；建议联系门店 |
| referral | 推荐关系 | `referral_id`、`inviter_member_id`、`invitee_lead_id` | R1–R4、PC | create/read relation | Amplifon IT 确认 Owner | SCRM/CRM/群脉待确认 | mock only | `referral.referralId` 等 | New Phase 1 contract | 关系/线索数据，最小返回 | 唯一关系、授权、保护期 | duplicate/protection conflict 由服务端返回 |
| referral | 推荐阶段 | `referral_stage`、`occurred_at`、`source_event_id` | R4、dashboard | ingest/read facts | Amplifon IT 确认 Owner | CRM/门店/群脉待确认 | local demo | `referral.currentStage` / `stages[]` | New Phase 1 contract | 关系数据 | CREATED→SHARED→VIEWED→AUTHORIZED→BOUND→ARRIVED→TESTED→PURCHASED | 延迟/缺失标记待确认，不能由前端点击代替事实 |
| referral | 分享渠道 | `share_channel`、`share_event_id` | R2、PC analytics | ingest event | Amplifon IT 确认 Owner | 事件库/群脉待确认 | local only | `shareEvents[]` | New Phase 1 contract | 最小化事件数据 | `WECHAT_FRIEND/MOMENTS_POSTER/SAVE_POSTER/COPY_CODE` | 渠道能力不可用时只给邀请码/联系路径 |
| referral | 奖励 | `reward_id`、`reward_status`、`reward_points` | R4、积分、PC rewards | read/write ledger result | Amplifon IT 确认 Owner | SCRM/积分/财务待确认 | local demo | `rewardStatus` / referral transaction | New Phase 1 contract | 财务关联数据 | 规则版本、源事件、幂等、退机扣回 | 未到账显示待确认；不由 UI 自动发放 |
| organization | 组织范围 | `scope_node_id`、`hierarchy_level`、`permitted_direct_children` | PC HQ/store | read authorization context | Amplifon IT 确认 Owner | 组织主数据/权限服务待确认 | local demo | `orgScope` / ops runtime | New Phase 1 contract | 权限数据 | GLOBAL → REGION → AREA → CITY → STORE；仅直接子级 | 403 则清空未授权数据，门店锁定 |
| audit | 操作审计 | `request_id`、`correlation_id`、`actor_id`、`before_after` | 所有写入/PC 动作 | write audit event | Amplifon IT 确认 Owner | 审计服务待确认 | integration required | `analytics.events[]`（演示） | New Phase 1 contract | 可能含个人/操作数据 | 写请求必须可追踪、可去重 | 审计不可写则操作不应声称完成 |

## IT / 群脉需提供的接口字段清单

| 接口主题 | 必需返回/接收字段 | 状态 | 联调证据 |
|---|---|---|---|
| 身份与授权 | `openid_or_unionid`（名称待确认）、`member_id`、`binding_status`、同意状态、token scope、`request_id` | IT 确认字段名/Owner | 脱敏请求响应、注销/换绑/拒绝案例 |
| 会员摘要/权益/会员码 | `member_id`、`tier_code`、`tier_label`、`member_code_status`、有效期、错误码 | IT 确认字段名/Owner | 成功、过期、权限不足、空数据 |
| 产品/门店/听测（existing retained） | product/store/test ID、归属、状态、脱敏展示字段、更新时间 | IT 确认现有接口映射 | 现有接口样例与屏幕对照 |
| 积分/商城/地址 | 余额、流水、SKU/价格/库存、地址 ID/掩码、订单 ID、幂等结果 | IT 确认现有接口映射 | 原子兑换成功、余额不足、重复提交 |
| 转介绍 | relationship IDs、资格结果/reason code、保护期、阶段事实事件、奖励/扣回、规则版本 | IT 与群脉共同确认职责 | 四类异常、一次性奖励和退机扣回 |
| 组织/PC/审计 | role、scope node、direct children、KPI as-of、操作人、前后值、审计号 | IT 确认字段名/Owner | HQ 下钻、门店锁定、403、审计查询 |
