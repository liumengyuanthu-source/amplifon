# 安湃声 Phase 1 Test Cases

状态说明：`PASS_PROTOTYPE` 表示本地 clickable + mock 已验证；`PENDING_INTEGRATION` 必须连接真实前后端/微信/CRM/SCRM 后执行，不能以 mock 代替通过。

## A. 当前可执行的原型测试

| ID | 场景 | 预期结果 | 当前状态 |
|---|---|---|---|
| UI-001 | 390×844 打开首页 | ZIP 视觉结构完整，无水平滚动 | PASS_PROTOTYPE |
| UI-002 | 1440×900 打开总部看板 | PC 后台布局与 ZIP 视觉语言一致 | PASS_PROTOTYPE |
| NAV-001 | 滚动首页并点击固定 Header/底栏 | Header 与五入口底栏保持固定，主 CTA 不被遮挡，进入目标页面 | PASS_PROTOTYPE |
| NAV-002 | 任意底栏点击会员码 | 进入 MP-MEMBER-CODE-01 | PASS_PROTOTYPE |
| NAV-003 | 任意底栏点击权益/我的/首页 | 进入对应 Canonical 页面 | PASS_PROTOTYPE |
| SVC-001 | 首页点击查看详情 | 进入服务页 | PASS_PROTOTYPE |
| SVC-002 | 点击预约、改期或其他不在本期的服务诉求 | 提供“查看门店”或“拨打400”，不进入新预约开发链 | PASS_PROTOTYPE |
| SVC-003 | 点击听力档案 | 显示 mock 成功/错误状态 | PASS_PROTOTYPE |
| BEN-001 | 点击去推荐 | 进入推荐有礼 | PASS_PROTOTYPE |
| BEN-002 | 点击积分商城 | 进入现有积分商城列表，可继续查看商品、地址与确认兑换演示 | PASS_PROTOTYPE |
| BEN-003 | 点击尚未纳入本期的权益核销 | 显示清晰边界与现有客服/门店兜底，不伪造新交易能力 | PASS_PROTOTYPE |
| CODE-001 | 点击会员码 | 执行 refreshMemberCode mock 并显示成功态 | PASS_PROTOTYPE |
| CODE-002 | `?state=expired` | 显示失效状态与刷新/返回路径 | PASS_PROTOTYPE |
| CODE-003 | 进入会员码后点击返回 | 返回首页，不形成死路 | PASS_PROTOTYPE |
| HOME-CARE-001 | 点击“建议本月做一次清洁保养” | 进入寻找门店，不出现预约 CTA | PASS_PROTOTYPE |
| HOTLINE-001 | 任意小程序页点击右侧 400 悬浮按钮 | 显示 400 联系确认与拨号动作 | PASS_PROTOTYPE |
| REF-001 | 首页点击生成邀请海报 | mock 成功后进入 MP-REFERRAL-02 | PASS_PROTOTYPE |
| REF-002 | 推荐页点击复制邀请码/活动规则 | 显示对应 mock 结果 | PASS_PROTOTYPE |
| REF-003 | 海报页分享/保存 | 显示独立成功反馈 | PASS_PROTOTYPE |
| REF-004 | 好友落地点击接受邀请 | mock 绑定成功并可进入 MP-REFERRAL-04 | PASS_PROTOTYPE |
| REF-005 | `?outcome=error` 执行绑定 | 显示确定性错误态，不跳转成功页 | PASS_PROTOTYPE |
| REF-006 | `?state=duplicate-binding` | 显示重复关系状态和退出路径 | PASS_PROTOTYPE |
| REF-007 | 推荐页点击进度卡 | 进入邀请进度页 | PASS_PROTOTYPE |
| REF-008 | 依次点击微信好友、朋友圈海报、保存相册、复制邀请码 | 四种动作均生成独立埋点，保存 channel、displayName、inviteCode 与事件时间 | PASS_PROTOTYPE |
| REF-009 | 查看邀请人姓名 | 前台显示微信昵称“爱听戏的王阿姨”；会员实名仍为“王秀兰”并按场景掩码，二者不互相覆盖 | PASS_PROTOTYPE |
| REF-010 | 推进王阿姨完整链路 | CREATED→SHARED→VIEWED→AUTHORIZED→BOUND→ARRIVED→TESTED→PURCHASED→REWARDED 可连续演示 | PASS_PROTOTYPE |
| REF-011 | 在邀请进度页点击提醒好友 | 显示提醒已发送的模拟反馈，并记录提醒事件 | PASS_PROTOTYPE |
| POINT-001 | 点击积分摘要 | 进入积分明细页 | PASS_PROTOTYPE |
| POINT-002 | 完成测听、购机、奖励到账与退机扣回 | 1260→38760；扣回购机奖励后为 8760，流水与 PC 统计同步 | PASS_PROTOTYPE |
| EXIST-001 | 点击“我的产品” | 进入现有产品列表，显示产品编号/状态/服务信息示例 | PASS_PROTOTYPE |
| EXIST-002 | 点击“寻找门店” | 进入现有门店列表，显示门店、城市、电话、距离与营业信息示例 | PASS_PROTOTYPE |
| EXIST-003 | 产品列表点击产品 | 进入 MP-PRODUCT-DETAIL-01，显示脱敏序列号、保修和验配门店待确认字段 | PASS_PROTOTYPE |
| EXIST-004 | 门店列表点击门店 | 进入 MP-STORE-DETAIL-01，电话、导航、选店与联系门店可操作，不出现新预约链 | PASS_PROTOTYPE |
| MALL-001 | 从权益/我的进入积分商城 | 进入现有商城首页并显示积分余额与商品列表 | PASS_PROTOTYPE |
| MALL-002 | 选择商品 | 进入商品详情并可选择数量 | PASS_PROTOTYPE |
| MALL-003 | 确认地址 | 进入地址确认页并保留收件人掩码 | PASS_PROTOTYPE |
| MALL-004 | 确认兑换 | 王阿姨可用积分 1,260→60，生成演示订单及 `MALL_REDEMPTION` 流水；真实事务仍待联调 | PASS_PROTOTYPE |
| MY-001 | 查看“我的” | 显示微信昵称、会员等级、订单五状态及产品/门店/听力/权益/商城/积分/优惠券/个人信息/协议入口；不出现家庭协同 | PASS_PROTOTYPE |
| MY-002 | 点击订单/帮助/电话 | 显示信息或门店联系兜底 | PASS_PROTOTYPE |
| MY-003 | 逐项点击个人中心 13 个模块 | 已有链进入对应页；待真实接口能力显示边界或门店/400 兜底，无死链 | PASS_PROTOTYPE |
| HEARING-001 | 完成听力测试三步问答 | 显示规则演示结果，可返回或寻找门店；不把演示结果写作诊断 | PASS_PROTOTYPE |
| STATE-001 | `?state=loading` | 显示加载态并可取消 | PASS_PROTOTYPE |
| STATE-002 | `?state=empty/error/permission-denied` | 显示对应文案与下一步 | PASS_PROTOTYPE |
| PC-001 | 总部打开看板 | 初始范围为 GLOBAL | PASS_PROTOTYPE |
| PC-002 | 逐级点击组织节点 | 依次 REGION→AREA→CITY→STORE，无跳级 | PASS_PROTOTYPE |
| PC-003 | STORE 叶子节点 | 不再显示下钻，仅可返回上级 | PASS_PROTOTYPE |
| PC-004 | 切换门店视角 | 范围锁定 STORE，不显示跨店选择 | PASS_PROTOTYPE |
| PC-005 | 打开门店绑定工作台 | 仅显示本店范围和审核动作 | PASS_PROTOTYPE |
| PC-006 | 点击绑定审核 | mock 返回成功并提示鉴权/审计待确认 | PASS_PROTOTYPE |
| PC-007 | 打开异常中心并处理 | mock 返回异常动作结果 | PASS_PROTOTYPE |
| PC-008 | 点击按需报告/导出 | 显示生成/导出结果；不出现定期推送 | PASS_PROTOTYPE |
| PC-009 | 逐项点击后台侧栏 | 邀请与绑定、埋点、奖励、会员、迁移、报告、规则七个路由均可达 | PASS_PROTOTYPE |
| PC-010 | 打开五个新增后台页面 | 1440px 无横向溢出，完整侧栏至少八个模块均可回跳 | PASS_PROTOTYPE |
| SEC-001 | 页面搜索“定期推送/订阅推送” | Phase 1 PC 页面无该入口 | PASS_PROTOTYPE |
| ANA-001 | 打开埋点监测页并推进链路 | 九阶段漏斗、四分享渠道、事件流、可用/待入账积分随同一 Demo Store 更新 | PASS_PROTOTYPE |
| ANA-002 | 触发规则建议 | 绑定未到店、到店未测听、奖励待结算、渠道集中等规则按当前状态显示，不自动处置或推送 | PASS_PROTOTYPE |
| IT-001 | 检查 IT 清单 | 会员、产品、门店、商城、转介绍、积分、组织、埋点等 13 个域均列出接口、字段、Owner/SoT 与证据要求 | PASS_PROTOTYPE |
| CONTRACT-001 | 静态契约校验 | 34 operations、22 entities、38 events、权限/fixtures 通过 | PASS_PROTOTYPE |

## B. 必须前后端/外部系统接入后执行

| ID | 场景 | 必要证据 | 当前状态 |
|---|---|---|---|
| INT-001 | 微信 OpenID/UnionID 与会员匹配 | 测试账号、请求/响应、CRM 会员记录 | PENDING_INTEGRATION |
| INT-002 | 会员服务摘要正确性 | CRM/门店系统记录与页面一致 | PENDING_INTEGRATION |
| INT-003 | 会员码真实生成、刷新、过期 | 服务端 token、过期与核验日志 | PENDING_INTEGRATION |
| INT-004 | 活动规则与奖励展示 | 规则版本、合规文案、SCRM 配置 | PENDING_INTEGRATION |
| INT-005 | 海报与微信分享 | 真机分享、图片授权、失败兜底 | PENDING_INTEGRATION |
| INT-006 | 被介绍人资格校核 | 会员、保护期和 reasonCode 证据 | PENDING_INTEGRATION |
| INT-007 | 并发重复绑定 | 同一幂等键只产生一条有效关系 | PENDING_INTEGRATION |
| INT-008 | 授权拒绝/撤回 | 微信授权与后端数据清理证据 | PENDING_INTEGRATION |
| INT-009 | CRM/YS/SCRM 进度事件 | 绑定、测听、购机、到账时间线一致 | PENDING_INTEGRATION |
| INT-010 | T+0/T+1 与退机扣回 | 积分流水、对账与扣回原因 | PENDING_INTEGRATION |
| INT-011 | 组织树与 direct children | 五级组织实例、无跳级、未授权节点 403 | PENDING_INTEGRATION |
| INT-012 | 门店范围锁定 | Store 账号无法读取其他门店/全国数据 | PENDING_INTEGRATION |
| INT-013 | KPI 定义和数据新鲜度 | 指标公式、分母、刷新时点、BI/CRM 对账 | PENDING_INTEGRATION |
| INT-014 | 绑定审核鉴权/审计 | actor、before/after、reason、requestId | PENDING_INTEGRATION |
| INT-015 | 异常动作权限/幂等 | 未授权拒绝、重复动作不重复写入 | PENDING_INTEGRATION |
| INT-016 | 报告生成/导出 | 权限、字段、文件内容、有效期、下载审计 | PENDING_INTEGRATION |
| INT-017 | 超时/5xx 安全重试 | correlationId、同一幂等键、无重复副作用 | PENDING_INTEGRATION |
| INT-018 | Partial/Stale 数据 | 部分范围、新鲜度与页面状态准确 | PENDING_INTEGRATION |
| INT-019 | 敏感数据与日志 | 掩码、最小化、日志/导出不泄露 PII | PENDING_INTEGRATION |
| INT-020 | Pilot 门店培训与回退 | 培训签到、任务完成率、问题单、回退演练 | PENDING_INTEGRATION |
| INT-021 | 我的产品接口和字段映射 | 产品实例、序列号掩码、型号、状态、适配/质保/服务日期与现有页面逐字段对账 | PENDING_INTEGRATION |
| INT-022 | 寻找门店接口和字段映射 | 门店层级、城市、地址、电话、经纬度、营业状态/时间、距离口径与现有页面逐字段对账 | PENDING_INTEGRATION |
| INT-023 | 积分商城接口和字段映射 | 商品、库存、积分价、图片、收货地址、兑换订单、扣分流水与录屏流程逐字段对账 | PENDING_INTEGRATION |
| INT-024 | 到店/测听/购机业务事件 | ARRIVED/TESTED/PURCHASED 的源系统、源事件 ID、业务时间、门店、会员和关系 ID 可追溯 | PENDING_INTEGRATION |
| INT-025 | 昵称、实名与会员等级 | 微信昵称、会员实名/掩码、CRM 等级 code、前台展示名、倍率和有效期映射无混用 | PENDING_INTEGRATION |
| INT-026 | 埋点与经营统计口径 | eventName、actor、screen、channel、campaign、组织范围、时间窗、去重规则与漏斗分母经 IT/业务确认 | PENDING_INTEGRATION |
| INT-027 | 会员与等级后台 | `getMembers` 与 CRM/SCRM 脱敏样例、等级代码、显示名来源和权限一致 | PENDING_INTEGRATION |
| INT-028 | 复聪大使迁移 | 历史 ID、目标会员、权益快照、冲突、回滚与审计可追溯 | PENDING_INTEGRATION |
| INT-029 | 积分与奖励对账 | CRM/YS/SCRM 的 relation/source event/txn/rule/balance 可串联且差异可复核 | PENDING_INTEGRATION |
| INT-030 | 规则版本 | 生效、审批、回滚、历史重算与灰度规则由后端校验并留审计 | PENDING_INTEGRATION |
| INT-031 | 听力测试题库与结果 | 题库版本、选项、评分规则、同意/隐私、结果保存与听力档案映射逐项确认 | PENDING_INTEGRATION |
| INT-032 | 全局 400 与门店联系策略 | 400 号码、服务时间、拨号权限、门店号码、不可用兜底和埋点口径确认 | PENDING_INTEGRATION |
| INT-033 | 个人中心现有能力 | 订单、优惠券、我的预约、听力档案与账户资料的接口、字段、权限和空/错状态逐项对账 | PENDING_INTEGRATION |

## C. 退出标准

SIT/UAT 不能仅凭原型通过。所有 Critical/High 用例必须通过；`PENDING_INTEGRATION` 必须变为 PASS/FAIL/BLOCKED 并附真实证据；任何 FAIL 都需 Owner、修复版本和复测日期。
