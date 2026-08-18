# 安湃声 Phase 1 前后端对接文档

版本：V1.0 Presales Contract Baseline  
规范源：`contracts/openapi.json`、`contracts/data-contracts.json`、`contracts/event-catalog.json`、`contracts/permissions.json`

## 1. 统一响应信封

```json
{
  "requestId": "string",
  "data": {},
  "asOf": "ISO-8601 timestamp",
  "source": "system-of-truth",
  "status": "success|empty|error|permission-denied|partial|stale",
  "errors": [{ "code": "string", "message": "string", "field": "optional" }]
}
```

当前 mock 固定使用 `asOf: illustrative`、`source: 待确认`、`status: mock`，不得作为真实生产响应示例。

## 2. API 清单

| Operation ID | Method / Path | 消费页面 | 预期 SoT/Owner |
|---|---|---|---|
| getMemberProfile | GET `/v1/member/profile` | 首页、我的 | CRM/群脉待确认 |
| getServiceSummary | GET `/v1/member/services/summary` | 首页、服务 | CRM/门店系统待确认 |
| getBenefits | GET `/v1/member/benefits` | 权益 | CRM/权益平台待确认 |
| getMemberCode | GET `/v1/member/code` | 会员码 | CRM/群脉待确认 |
| refreshMemberCode | POST `/v1/member/code/refresh` | 会员码 | CRM/群脉待确认 |
| getReferralRules | GET `/v1/referrals/rules` | 推荐有礼 | SCRM/活动配置待确认 |
| createInvitation | POST `/v1/referrals/invitations` | 推荐有礼、邀请海报 | SCRM/群脉待确认 |
| checkReferralEligibility | POST `/v1/referrals/eligibility-checks` | 好友落地 | CRM/SCRM待确认 |
| bindReferral | POST `/v1/referrals/bindings` | 好友落地、门店工作台 | CRM/SCRM待确认 |
| getReferralProgress | GET `/v1/referrals/progress` | 邀请进度 | CRM/YS/SCRM待确认 |
| getPointsAccounts | GET `/v1/points/accounts` | 权益、积分、我的 | CRM/积分系统待确认 |
| getOrganizationContext | GET `/v1/organizations/context` | PC 看板、工作台 | 组织主数据/权限服务待确认 |
| getDashboardMetrics | GET `/v1/operations/dashboard` | PC 看板 | CRM/SCRM/BI待确认 |
| getExceptions | GET `/v1/operations/exceptions` | 异常中心、工作台 | CRM/SCRM待确认 |
| submitBindingReview | POST `/v1/operations/binding-reviews` | 门店工作台、异常中心 | 运营 Owner 待确认 |
| actOnException | POST `/v1/operations/exceptions/{exceptionId}/actions` | 异常中心 | 运营 Owner 待确认 |
| generateMonthlyReport | POST `/v1/operations/reports/monthly` | PC 看板 | 报表服务待确认 |
| exportMonthlyReport | GET `/v1/operations/reports/{reportId}/export` | PC 看板 | 报表服务待确认 |
| getProducts | GET `/v1/member/products` | 我的产品 | 现有产品域待确认 |
| getProductDetail | GET `/v1/member/products/{productId}` | 产品详情 | 现有产品域待确认 |
| getStores | GET `/v1/stores` | 寻找门店 | 门店主数据/现有接口待确认 |
| getStoreDetail | GET `/v1/stores/{storeId}` | 门店详情 | 门店主数据/现有接口待确认 |
| getMallCatalog | GET `/v1/mall/catalog` | 积分商城 | 现有商城域待确认 |
| getMallProduct | GET `/v1/mall/products/{skuId}` | 商城商品详情 | 现有商城域待确认 |
| getAddresses | GET `/v1/member/addresses` | 地址、确认兑换 | 现有商城/会员域待确认 |
| upsertAddress | POST `/v1/member/addresses` | 地址 | 现有商城/会员域待确认 |
| createRedemption | POST `/v1/mall/redemptions` | 确认兑换 | 现有商城/积分域待确认 |
| getAnalyticsSummary | GET `/v1/operations/analytics/referral` | 埋点监测与建议 | 项目事件库/BI待确认 |
| ingestBusinessEvent | POST `/v1/integration/events` | 进度聚合、PC分析 | CRM/门店/YS/SCRM适配器 |
| getMembers | GET `/v1/operations/members` | 会员与等级 | CRM/SCRM待确认 |
| getAmbassadorMigration | GET `/v1/operations/ambassadors/migration` | 复聪大使迁移 | 历史大使主数据待确认 |
| getRewardReconciliation | GET `/v1/operations/rewards/reconciliation` | 积分与奖励对账 | SCRM积分/财务口径待确认 |
| getReports | GET `/v1/operations/reports` | 报告中心 | 报表服务待确认 |
| getRuleVersions | GET `/v1/operations/rules` | 规则配置 | 业务/SCRM配置待确认 |

## 3. 请求约定

- Header：`Authorization`、`X-Request-Id`、`X-Correlation-Id`、`X-Client-Version`；具体鉴权机制待确认。
- 写操作：必须带 `Idempotency-Key`，服务端保证相同主体/业务键的幂等结果。
- 时间：ISO 8601，明确时区；业务日期统一 Asia/Shanghai，规则待确认。
- 分页：建议 cursor 模式；`pageSize` 上限待确认。
- 组织范围：客户端只传当前已授权 `nodeId`；服务端重新校验角色和 descendants。
- 隐私：手机号等敏感字段由后端掩码；小程序不得缓存完整手机号或导出内容。

## 4. 组织下钻契约

层级固定为 `GLOBAL → REGION → AREA → CITY → STORE`。`getOrganizationContext` 返回当前节点、viewScope、permittedDirectChildren 和 scopeLocked。总部仅能选择直接子节点；门店 `scopeLocked=true` 且 children 为空。任何跨级 nodeId、未授权 nodeId 或前端伪造范围必须由后端拒绝并返回 `PERMISSION_DENIED`。

## 5. 转介绍写入与状态机

1. `createInvitation` 生成 invitationId/shareToken；失效与撤回规则待确认。
2. `checkReferralEligibility` 返回 eligible、reasonCode 与可展示文案 key。
3. `bindReferral` 使用 invitationId + 被介绍人规范身份 + Idempotency-Key；重复关系返回确定性代码，不创建新记录。
4. `getReferralProgress` 聚合绑定、到店、测听、购机、积分发放/扣回事件；每个节点包含 eventId、occurredAt、source、status。
5. 前端只解释服务端状态，不自行判断保护期、奖励倍率或到账时间。

状态机为 `CREATED→SHARED→VIEWED→AUTHORIZED→BOUND→ARRIVED→TESTED→PURCHASED→REWARDED`，退机进入 `CLAWED_BACK`。`ARRIVED` 必须使用 IT 确认的 CRM/门店事实事件，不能由前端浏览、定位或按钮点击推断。

## 5.1 名字与等级字段

- 分享展示名：`wechatNickname`；用户撤回或无授权时使用合规 fallback。
- 业务核对：`memberNameMasked`；完整姓名仅在获授权的服务端/门店流程使用。
- 主键：`memberId/relationId`；任何昵称、姓名均不得用于绑定、幂等或积分结算。
- 等级：`levelCode`、`levelDisplayName`、`rewardMultiplier`、`ruleVersion` 分离返回；后端按版本计算奖励。

## 5.2 录屏现有接口

我的产品、寻找门店和积分商城继续调用现有域；列表与详情分别建 operation，商城确认使用 `createRedemption` 表达库存、积分和订单的原子边界。本项目通过 adapter 统一响应信封，不重建产品、门店或商城后台。IT 所需字段和脱敏样例见 `IT_Interface_Field_Checklist.md`。

## 6. 错误与 UI 映射

| Error/Status | UI 行为 |
|---|---|
| empty | 显示无记录与下一步，不伪造示例列表 |
| permission-denied / 403 | 隐藏受限数据，保留申请权限/人工核对路径 |
| expired | 刷新会员码/邀请/报表链接，或联系门店 |
| DUPLICATE_BINDING | 说明已存在关系，不重复提交 |
| PROTECTION_CONFLICT | 显示冲突解释，规则和人工处理路径待确认 |
| partial / stale | 展示数据范围与更新时间，不将部分值呈现为全量 |
| timeout / 5xx | 保留输入与上下文，允许安全重试；写请求使用同一幂等键 |

## 7. 权限与审计

- 后端是权限最终执行点；前端按钮隐藏仅用于体验。
- 绑定审核、异常动作、报表生成/导出必须记录 actor、role、scope、requestId、before/after、reason、timestamp、evidenceRef。
- 导出文件需短期有效 URL、访问校验和下载审计；保留期待确认。
- IT_AUDITOR 默认只读；角色矩阵详见 `contracts/permissions.json`。

## 8. Mock Adapter

页面加载 `app/shared/contracts.js` 与 `app/shared/mock-api.js`。调用：

```js
await window.AmplifonMockApi.request('getMemberProfile', {}, {
  outcome: 'success', // success | empty | error | permission-denied
  delay: 160
});
```

生产接入时保留 operationId 和响应信封，仅替换 adapter；不得把 fixtures 中的示例值复制到生产逻辑。

## 9. 联调前必须确认

| 项目 | 当前状态 | 联调进入条件 |
|---|---|---|
| API host、网络与鉴权 | 待确认 | SIT 环境、证书、token/签名方案可用 |
| 系统 Owner 与 SoT | 待确认 | 每个实体和 operation 有 Owner |
| OpenID/UnionID/会员映射 | 待确认 | 测试账号和注销/换绑规则明确 |
| 活动、保护期、奖励、退机 | 待确认 | 规则版本与 reasonCode 明确 |
| 积分双账户与对账 | 待确认 | 账户定义、流水、T+0/T+1 与扣回事件明确 |
| 组织树与权限 | 待确认 | 五级层级、角色、direct children API 和门店锁定可测 |
| 指标与刷新 | 待确认 | 每个 KPI 的公式、分母、周期、来源和 SLA 明确 |
| 错误码与审计 | 待确认 | 错误码表、幂等、审计字段和查询方式明确 |
| 报表 | 待确认 | 格式、字段、权限、生成 SLA、保留期明确 |

## 10. 联调验收证据

每个 operation 至少保留：请求/响应样例、correlationId、成功/错误/权限/空数据证据、数据 Owner 签字、页面截图、测试用例编号、已知限制。没有真实前后端证据的用例在 `Test_Cases.md` 中保持 `PENDING_INTEGRATION`。
