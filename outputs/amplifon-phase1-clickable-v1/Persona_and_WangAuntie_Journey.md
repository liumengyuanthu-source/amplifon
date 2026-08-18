# 安湃声 Phase 1 等级 Persona 与王阿姨端到端演示链

版本：V1.0 · Presales Rule-based Demo  
说明：等级代码、等级展示名、倍率和门槛均应由 SCRM/CRM 配置接口返回。本文 `L1–L4` 是稳定的概念代码；除 ZIP 已展示的“金卡会员 ×1.5”外，不推断其他生产展示名或倍率。

## 1. 分等级 Persona

| Persona | 概念等级 | 前端展示名 | 核心目标 | 主要阻力 | 设计响应 |
|---|---|---|---|---|---|
| P-L1 初阶会员 | `L1` | `level_display_name` 待接口返回 | 找到门店、产品、积分和基础权益 | 不理解等级、入口过多 | 首页优先任务；用一句话解释等级；保留人工联系 |
| P-L2 成长会员 | `L2` | 待接口返回 | 看清距升级还差什么、积分何时到账 | 定级积分与可用积分易混淆 | 双账户分开；每笔流水写明来源、时间和状态 |
| P-L3 王阿姨 | `L3` | 演示显示“金卡会员” | 把可信听力服务分享给熟人并追踪结果 | 担心操作复杂、奖励不透明 | 一键生成、四种分享、时间线、积分余额前后变化 |
| P-L4 高等级会员 | `L4` | 待接口返回 | 确认高等级权益、服务确定性和推荐规则 | 权益条件复杂、怕承诺不一致 | 服务条件、有效期、门店兜底和规则版本可见 |

通用数据原则：

- `level_code` 用于稳定逻辑和接口判断。
- `level_display_name` 用于页面显示，可由业务配置更名。
- `reward_multiplier` 用于规则计算，由后端返回并带 `rule_version`。
- 页面不根据中文等级名推断倍率，不把“金卡会员”当数据库主键。

## 2. 名字与身份显示规则

王阿姨演示数据：

| 字段 | 演示值 | 用途 |
|---|---|---|
| `member_id` | `M-DEMO-WANG-001` | 系统关联主键，不显示给好友 |
| `member_name` | 王秀兰 | 业务核对字段，仅在授权的 CRM/门店场景使用 |
| `member_name_masked` | 王** | 后台列表和异常核对默认显示 |
| `wechat_nickname` | 爱听戏的王阿姨 | 微信分享和邀请海报的社交显示名 |
| `display_name` | 爱听戏的王阿姨 | 前端解析后的最终显示名 |
| `display_name_source` | `WECHAT_NICKNAME` | 解释页面为何显示此名字 |

解析建议：分享场景优先使用用户授权的 `wechat_nickname`；业务核对场景使用脱敏 `member_name_masked`；任何名字都不能用作绑定、去重或积分结算键。

## 3. 王阿姨完整动作链

| Step | 王阿姨/好友动作 | 前端变化 | 后端/Demo Store | 积分变化 | 埋点 |
|---|---|---|---|---|---|
| W01 | 王阿姨打开首页 | 显示会员等级、现有服务和推荐入口 | 读取 Member/Profile、Level Config | 1,260 → 1,260 | `mini_program_open`、`home_task_view` |
| W02 | 打开“推荐有礼” | 显示双方权益、规则版本和倍率 | 创建/读取 campaign | 不变 | `benefit_action_click`、`referral_landing_view` |
| W03 | 生成邀请 | 生成 `invitation_id`、小程序码、海报 | `CREATED` | 不变 | `referral_invite_generate` |
| W04 | 发给微信好友 | 模拟微信好友分享结果 | `SHARED/WECHAT_FRIEND` | 不变 | `referral_share(channel)` |
| W05 | 生成朋友圈海报 | 模拟生成不同版式海报 | `SHARED/MOMENTS_POSTER` | 不变 | 同上 |
| W06 | 保存到相册 | 显示权限/保存成功或失败 | `SHARED/SAVE_ALBUM` | 不变 | 同上 |
| W07 | 复制邀请码 | 显示复制结果和邀请码 | `SHARED/COPY_CODE` | 不变 | 同上 |
| W08 | 李叔叔打开邀请 | 进入好友落地页 | `VIEWED` | 不变 | `referral_landing_view` |
| W09 | 李叔叔授权手机号 | 展示用途、授权结果 | `AUTHORIZED` | 不变 | `referral_accept_click` |
| W10 | 系统资格校核并绑定 | 成功或冲突分支 | `BOUND`；写 relation/audit | 不变 | `referral_bind_result` |
| W11 | 李叔叔到店 | 王阿姨端显示“已到店，待测听” | `ARRIVED`；事实源待 IT 映射 | 不变 | 业务事件，不由前端点击代替 |
| W12 | 李叔叔完成测听 | 显示测听奖励待结算 | `TESTED`；CRM Hearing Test | 待入账 +7,500 | `referral_progress_view` |
| W13 | 李叔叔购机 | 显示购机奖励待结算 | `PURCHASED`；YS Order | 待入账累计 +37,500 | 同上 |
| W14 | 积分结算到账 | 流水新增测听与购机两笔 | `REWARDED`；SCRM Points | 1,260 → 38,760 | 奖励结果事件 |
| W15 | 可选：李叔叔退机 | 显示扣回原因和流水 | `CLAWED_BACK`；YS/SCRM 对账 | 38,760 → 8,760 | 扣回结果事件 |

积分数值为当前设计中的演示规则：测听基础 5,000、购机演示基础 20,000、L3 演示倍率 1.5。生产必须由 `reward_rule` 接口返回，前端不得硬编码。

## 4. 四种分享的可交互验收

1. 发给微信好友：记录 `WECHAT_FRIEND`，分享卡显示微信昵称。
2. 生成朋友圈海报：记录 `MOMENTS_POSTER`，生成带小程序码的海报预览。
3. 保存到相册：记录 `SAVE_ALBUM`，覆盖授权拒绝和重试提示。
4. 复制邀请码：记录 `COPY_CODE`，保留海报服务失败时的兜底。

四个动作可以重复，但 `invitation_id` 不变；每次产生不同 `share_event_id`。分享次数不等于去重邀请人数，统计必须分别展示。

## 5. 前台与 PC 一致性验收

- 前端和 PC 读取相同的 `relation_id=REL-DEMO-001`。
- 王阿姨端阶段变化后，PC 的漏斗、事件流和建议规则同步变化。
- PC 显示昵称时同时标注来源；需要业务核对时只显示脱敏会员姓名。
- 奖励到账和扣回都产生独立积分流水；余额不得仅由前端动画计算。
- `ARRIVED` 未有事实事件时显示“到店数据待同步”，不能自动跳到 `TESTED`。
