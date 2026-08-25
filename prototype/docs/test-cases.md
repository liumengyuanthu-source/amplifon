# Phase 1 测试用例与验收矩阵

`LOCAL PASS` 只说明当前 HTML、selector、DemoStore 和本地 mock 行为已被自动化验证；不代表生产接口成功。`INTEGRATION REQUIRED` 均为 **接口联调后验收**，未满足 gate 前不得关闭。`OUT OF SCOPE` 是范围回归，确认系统没有误做该能力。

| ID | Classification | Persona / precondition | Steps | Expected UI & state/API | Gate / owner | Evidence |
|---|---|---|---|---|---|---|
| TC-01 | LOCAL PASS | 上善若水；home `identity=guest` | 打开首页/我的 | GUEST 昵称可见，`[data-member-private]` 不显示 | local | `validate-identity-states.mjs` |
| TC-02 | LOCAL PASS | 王阿姨；member fixture | 打开首页、我的 | `[data-display-salutation]` 的 rendered `textContent` 为“王阿姨”；等级和私有模块可见；CRM 名不替代称呼 | local | `validate-identity-states.mjs` |
| TC-03 | LOCAL PASS | 李伯伯；`r3?invitee=1` | 打开受邀页/积分页 | INVITEE 保留昵称，不能见邀请人积分/订单 | local | `validate-referral-runtime.mjs` |
| TC-04 | LOCAL PASS | 三身份 fixture | 访问商城/确认页 | 访客/受邀人只能浏览，不能见余额/地址或点击兑换 | local | `validate-commerce-runtime.mjs` |
| TC-05 | LOCAL PASS | member fixture | 打开产品、门店、听测并返回 | 现有入口可达，页面不发生外部网络跳转 | local | `validate-business-runtime.mjs` |
| TC-06 | LOCAL PASS | 王阿姨在 R2 | 点击 `data-action="share"` | 焦点进入分享弹层，Escape/Tab 循环可用 | local | `validate-referral-runtime.mjs` |
| TC-07 | LOCAL PASS | R2 邀请海报 | 点击“发给微信好友” | 记录一条本地 `WECHAT_FRIEND` 分享意图，并直接进入 `r3.html?invitee=1`；不经过演示器中转页 | local | `validate-referral-runtime.mjs` |
| TC-08 | LOCAL PASS | 李伯伯在 R3 | 输入非 `8826`，提交 | 显示联系门店，无绑定关系写入 | local | `validate-referral-runtime.mjs` |
| TC-09 | LOCAL PASS | 李伯伯在 R3 | 输入 `8826`，提交 | SHARED→VIEWED→AUTHORIZED→BOUND；`LEAD-DEMO-001` 写入 | local | `validate-referral-runtime.mjs` |
| TC-10 | LOCAL PASS | 已 `BOUND` referral；会员从 R1 或“我的推荐”进入 | 打开 R4 | `REF-DEMO-001` 显示李伯伯“已绑定 / 待测听”；另有 2 张明确标识“历史演示”的视觉卡；页内声明生产数据以 SCRM／IT 为准；无人工阶段推进 | local | `validate-referral-runtime.mjs` / `validate-final-cross-task.mjs` |
| TC-11 | OUT OF SCOPE | R4、points、PC | 搜索奖励与人工 ARRIVED/TESTED/PURCHASED 推进 | 不由本次转介绍主线写奖励、到店、测听或购机；后续事实只能等待集成事件 | scope | `validate-referral-runtime.mjs` |
| TC-12 | LOCAL PASS | member，余额 2680 | 商城→商品→地址→确认 | SKU `SKU-DRYBOX-001` 可见，确认后 2680→1480 | local | `validate-commerce-runtime.mjs` |
| TC-13 | LOCAL PASS | member，低余额 fixture | 确认兑换 | 显示积分不足，不写订单/流水 | local | `validate-commerce-runtime.mjs` |
| TC-14 | LOCAL PASS | member，确认页 | 快速连续点击确认 | 只创建一笔本地订单和一次扣分 | local | `validate-commerce-runtime.mjs` |
| TC-15 | LOCAL PASS | 任何身份 | 检查地址/手机号/序列号 UI | 只使用掩码展示；无外部资源 | local | `validate-commerce-runtime.mjs` |
| TC-16 | LOCAL PASS | 服务/门店页 | 点击电话、导航、选择徐汇门店 | 只给本地意图/反馈，不创建预约、电话或地图调用；移动选择、member home store、referral scope 与 PC 均为 `STORE-XUHUI-001` | local | `validate-business-runtime.mjs` / `validate-final-cross-task.mjs` |
| TC-17 | OUT OF SCOPE | 首页/服务/我的 | 搜索预约相关 UI 与状态 | 无下次预约/同步成功；常规服务链不新增预约流程或同步 | scope | `validate-business-runtime.mjs` |
| TC-18 | LOCAL PASS | HQ dashboard | 依次点击右侧 HQ → REGION → CITY → STORE（总部 → 大区 → 城市 → 门店）Tab，并切换近一月 | 当前范围、五项累计指标、转化比例和明细同步更新；组织节点必须来自 machine-readable contract | local | `validate-dashboard-drilldown.mjs` / `validate-dashboard-summary-runtime.mjs` / `validate-final-cross-task.mjs` |
| TC-19 | LOCAL PASS | Store dashboard | 尝试进入 HQ/换门店 | 无总部入口、无跨店数据；范围锁定 | local | `validate-dashboard-drilldown.mjs` |
| TC-20 | LOCAL PASS | 手机 R4 后打开 HQ/Store | 对比 referral/奖励 | PC 与移动端消费同一 DemoStore，范围过滤正确 | local | `validate-dashboard-drilldown.mjs` |
| TC-21 | LOCAL PASS | 375/390/430 与 1440 | 运行布局检查 | shell、触控、桌面布局与点击链稳定 | local | `validate-responsive.mjs` + screenshot artifacts |
| TC-22 | INTEGRATION REQUIRED | 测试账号、同意记录 | 登录/撤回/换绑/未授权访问 | 身份、昵称、CRM 姓名、display salutation 遵守同意和 RBAC | I-01 / Amplifon IT 确认 Owner | 脱敏请求/响应、403、correlation ID |
| TC-23 | INTEGRATION REQUIRED | 现有产品/门店/听测账户 | 请求 list/detail/empty/error | existing retained 字段映射正确；无数据不显示演示成功 | I-02 / Amplifon IT 确认 Owner | API 样例、页面截图、错误码 |
| TC-24 | INTEGRATION REQUIRED | 积分/库存/地址测试数据 | 正常兑换、库存不足、余额不足、超时重试 | 一个幂等键只能产生一个订单、一次扣分；数据以账本为准 | I-03 / Amplifon IT 确认 Owner | request ID、相同 key 双请求、账本/订单对账 |
| TC-25 | INTEGRATION REQUIRED | 受邀手机号、规则版本 | 校验、授权、重复、保护期、撤回 | 服务端返回允许/拒绝和 reason code；前端不自行判定 | I-04 / IT + 群脉确认 Owner | 四类响应、审计和隐私同意证据 |
| TC-26 | INTEGRATION REQUIRED | 真实到店/测听/购机/退机事件 | 事件入站、查询进度、发奖/扣回 | ARRIVED 与 TESTED 分离；奖励仅按服务端规则入账/扣回 | I-04 / IT + 群脉确认 Owner | source event、时序、积分账本对账 |
| TC-27 | INTEGRATION REQUIRED | HQ、store、forged scope token | 逐级查询/直接传跨级 node | HQ 仅 direct children；store 锁定；伪造范围返回 403 并审计 | I-05 / Amplifon IT 确认 Owner | RBAC log、403、audit record |
| TC-28 | INTEGRATION REQUIRED | PC 运营账号 | 审核、异常、按需报告/导出 | 需要 role/scope/reason/idempotency/audit；仅按需生成 | I-05/I-06 / Amplifon IT 确认 Owner | 前后值、导出访问日志、保留期策略 |
| TC-29 | INTEGRATION REQUIRED | 事件 SDK/adapter | 发送允许和拒绝事件 | event ID、screen ID、关系 ID 受 schema 校验且可追溯 | I-06 / Amplifon IT 确认 Owner | ingestion response、dead-letter/错误证据 |
| TC-30 | OUT OF SCOPE | 任意角色 | 验证家庭/自动触达/预约 | 不出现家庭协同、定期推送、订阅、自动报告或预约同步 | scope | 页面库存、静态/运行时扫描 |
| TC-31 | LOCAL PASS | 李伯伯在 R3；本地授权使 `REF-DEMO-001` 为 `BOUND` | **R3 BOUND → 门店列表 → 预约入口**；选择 `STORE-XUHUI-001` | 到达 `appointment.html?flow=referral&store=STORE-XUHUI-001`；保留 `referral_id`、`invitee_lead_id`、`store_id`、`source=referral`、`identity_mode=INVITEE`、`binding_status=BOUND`；page arrival 不改变 referral 状态 | local | `validate-referral-runtime.mjs` / `validate-business-runtime.mjs` |
| TC-32 | INTEGRATION REQUIRED | 现有预约流程测试账号与字段样本 | 将 store/name/masked phone/date/time/staff display 与预约入口逐项比对 | production appointment interface/field evidence 验证每个 display-only existing-flow field 的 SoT、授权、掩码、empty/error；不把本地显示当生产数据 | I-02 / Amplifon IT 确认 Owner | 脱敏请求/响应、字段字典、授权与 empty/error 截图 |
| TC-33 | OUT OF SCOPE | 预约入口 | 点击“确认预约”、检查 DemoStore、事件和网络 | appointment submit/sync remains OUT OF SCOPE：只显示边界反馈；不创建预约对象、ID、状态、写字段、API 或 submit/confirmed/synced event | scope | `validate-business-runtime.mjs` / static event inventory |
| TC-34 | LOCAL PASS | referral entry chain | 到达门店列表、选择门店、到达预约页 | 本地按顺序记录 `store_list_view`、`store_selected`、`appointment_page_view`；每项包含 referral context，且无预约写事件 | local | `validate-referral-runtime.mjs` / `validate-business-runtime.mjs` |
| TC-35 | LOCAL PASS / INTEGRATION REQUIRED | 总部运营进入小程序监测 | 切换访问人数/打开次数/访问页面数并查看事件码映射 | 原型明确 We分析原生能力和演示布局；至少 8 个唯一 Amplifon 事件码；不将分享点击解释为转发成功；真实事件/导出/API 待 IT | I-06 | `validate-pc-operations-restructure.mjs` |
| TC-36 | LOCAL PASS / INTEGRATION REQUIRED | 总部/门店运营进入奖励和会员 | 组合筛选，切换奖励流水/推荐关系、会员明细/等级更新 | 奖励摘要与明细分层；会员等级为玲珑/银卡/金卡/复聪大使；生产汇总待 SCRM | I-04/I-05 | `validate-pc-operations-restructure.mjs` |
| TC-37 | LOCAL PASS / INTEGRATION REQUIRED | 进入报告中心 | 多选组织、取消默认指标、生成报告和下载模板 | 本地反馈明确；真实 Excel 待接口；无定期推送、订阅或自动邮件 | I-06 | `validate-pc-operations-restructure.mjs` |

## 接口联调关闭规则

1. 负责人先满足对应 I-01 至 I-06 的 entry criteria；否则用例状态保持 `INTEGRATION REQUIRED`。
2. 每个联调用例必须同时附：脱敏请求/响应、request/correlation ID、成功和失败态截图、数据 Owner 确认、审计记录（写操作）以及复测日期。
3. 出现 5xx/timeout 时，写操作必须用相同 `Idempotency-Key` 查询或重试；没有账本/审计证据不能标记 PASS。
4. UAT 仅在 TC-22–TC-29 都完成证据审阅后启动；OUT OF SCOPE 用例持续作为范围回归。
