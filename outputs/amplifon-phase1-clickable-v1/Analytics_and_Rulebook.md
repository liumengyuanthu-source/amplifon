# 转介绍埋点监测与 Rule-based 建议手册

## 1. 监测层次

1. 客户端行为：页面曝光、点击、生成、分享尝试、授权与查看进度。
2. 服务端业务：绑定、到店、测听、购机、奖励、扣回。
3. 数据质量：延迟、重复、缺失、乱序、对账差异。

客户端行为不能替代业务事实。例如点击“查看门店”不代表到店，前端展示“分享成功”也不能证明好友已收到消息。

## 2. 核心统计

| 指标 | 去重/公式 | 建议来源 |
|---|---|---|
| 邀请人数 | `count(distinct invitation_id)` | Invitation Service |
| 分享次数 | `count(share_event_id)`，按 channel 拆分 | Share Event |
| 落地人数 | `count(distinct invitation_id + anonymous_id)` | 小程序埋点 |
| 授权率 | 授权成功人数 / 落地人数 | 微信授权 + 后端结果 |
| 绑定率 | 有效 relation / 授权成功人数 | Binding Service |
| 到店率 | ARRIVED relation / BOUND relation | CRM/门店事件 |
| 测听率 | TESTED relation / ARRIVED 或 BOUND，分母需业务确认 | CRM Hearing Test |
| 购机率 | PURCHASED relation / TESTED relation | YS Order |
| 奖励准确率 | 正确流水 relation / 应结算 relation | SCRM + 对账 |

## 3. Rule-based 建议

| Rule ID | 触发条件（示例，阈值待确认） | 建议 | Owner | 抑制条件 |
|---|---|---|---|---|
| RB-01 | 邀请已创建但 24h 无分享事件 | 检查分享入口可发现性与微信错误 | 产品/前端 | 用户已退出或撤回授权 |
| RB-02 | 仅一个分享渠道占比 >90% | 优化其他渠道文案与位置 | 产品/运营 | 活动策略明确只推单渠道 |
| RB-03 | BOUND 后 14 天无 ARRIVED | 门店在合规权限内人工核对 | 门店运营 | 不可联络/已拒绝/保护期冲突 |
| RB-04 | ARRIVED 后 1 天无 TESTED | 核对到店/测听事件是否缺失 | IT/门店 | 到店目的非测听 |
| RB-05 | TESTED 后超过 T+1 未奖励 | 检查 CRM 事件、规则和积分幂等 | IT/积分运营 | has_loss/资格不满足 |
| RB-06 | PURCHASED 后超过 T+0 未奖励 | 检查 YS 订单状态与积分结算 | IT/积分运营 | 未取机/订单撤销 |
| RB-07 | 同一 source_event_id 重复 | 幂等拒绝并进入审计 | IT | 合法更正事件使用新版本号 |
| RB-08 | 已退机但无 CLAWED_BACK | 检查退机事件与扣回对账 | 财务/积分运营 | 业务规则明确不扣回 |

建议必须展示触发证据、事实源、事件时间与 `trace_id`；Phase 1 不做定期推送或自动处置。
