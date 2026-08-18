# 安湃声 Phase 1 当前验证报告

验证日期：2026-08-18  
验证对象：`outputs/amplifon-phase1-clickable-v1`  
结论：本地 clickable、来源映射、契约和关键浏览器链已通过；真实系统集成、真机微信与 Pilot 用例仍为 `PENDING_INTEGRATION`，本报告不把它们标记为通过。

## 1. 自动化静态验证

| 验证项 | 结果 | 证据 |
|---|---|---|
| ZIP/录屏来源映射 | PASS | 28 个页面/视图映射，本地资产可读；现有产品、门店、积分商城标注 REC-0818 录屏证据 |
| API/数据/事件/权限 | PASS | 34 operations、22 entities、38 events、六角色、五级组织 |
| 移动端 runtime | PASS | 18 页、五入口导航、产品/门店详情、商城兑换、8 类状态，家庭协同/新预约不扩范围 |
| PC runtime | PASS | 10 页/视图、HQ/STORE 双视角、五级下钻、8 个侧栏模块、转介绍埋点与规则建议 |

## 2. 浏览器实测

### 移动端 390×844

- 首页实际 viewport 390×844，document scrollWidth=390，无水平滚动。
- 首页点击“生成邀请海报”后显示 mock 成功态，点击“继续”进入 `MP-REFERRAL-02`。
- `MP-REFERRAL-03` 点击“手机号一键授权 · 接受邀请”后显示“邀请关系已提交”，继续进入 `MP-REFERRAL-04`。
- “我的产品”“寻找门店”与积分商城沿用现有能力并已补齐点击演示；新预约链路和家庭协同未纳入本期。
- 375×812 实测可从产品列表进入产品详情、从门店列表进入门店详情；电话、导航和选店动作可触发演示反馈。
- 积分明细可进入商城；确认兑换后可用积分从 1,260 变为 60，同时生成订单和 `MALL_REDEMPTION` 流水。
- 王阿姨四种分享方式均可点击，前台显示微信昵称“爱听戏的王阿姨”，CRM 会员实名“王秀兰”独立保存。
- 完整业务阶段可推进到 ARRIVED→TESTED→PURCHASED→REWARDED，并可模拟退机扣回；积分从 1260 变为 38760，扣回后为 8760。

### PC 1440×900

- 总部看板 viewport 1440×900，document scrollWidth=1440，无水平滚动。
- 初始面包屑为 `GLOBAL · 全国`；实际点击顺序为 REGION→AREA→CITY→STORE。
- STORE 叶子节点显示“不可继续下钻”，仍可返回上级。
- 门店视角显示 `STORE · 示例：徐汇门店`，范围按钮被锁定。
- 门店绑定工作台实际打开并触发“审核已提交（示例）”。
- 数据看板、邀请与绑定、埋点监测、积分与奖励、会员与等级、复聪大使迁移、报告中心、规则配置均为实际可达路由。
- 埋点监测页可看到九阶段漏斗、四类分享渠道、事件证据、积分与 rule-based 建议；建议仅提示人工核查，不自动处置或推送。
- 历史核心截图保留在 `implementation-captures/`；本轮新增页面以 375/1440 浏览器几何、路由和状态断言作为最新证据。
- 新增浏览器证据位于 `artifacts/`：王阿姨奖励到账移动页与 1440×900 埋点统计页，分享、阶段、积分和扣回链路全部通过。

## 3. 已知限制与未验证项

1. 所有业务数据为 illustrative mock；真实 CRM/SCRM/YS/组织/积分/报表响应未接入。
2. 微信授权、好友分享、朋友圈海报、保存相册、复制邀请码和公众号跳转仅模拟交互，需真机验证。
3. 保护期、奖励、积分、退机、指标公式、刷新 SLA、异常码和审计字段待确认。
4. 生产鉴权、幂等、权限穿透测试、导出文件和安全/隐私评审待 SIT/UAT。
5. Pilot 门店培训、现场任务和回退演练尚未执行。

## 4. Gate 状态

| Gate | 状态 | 说明 |
|---|---|---|
| G0 范围 | PASS_FOR_REVIEW | Phase 1 与 Phase 2 边界已明确，待客户确认 |
| G1 UX/UI | PASS_PROTOTYPE | ZIP 视觉、28 个映射、关键点击链和 design QA 已通过 |
| G2 契约 | PASS_BASELINE | 契约完整但 Owner/SoT/字段需 IT 确认 |
| G3 开发准备 | PASS_BASELINE | mock adapter 与 operationId 已就绪 |
| G4 SIT | PENDING_INTEGRATION | 等待真实前后端 |
| G5 UAT/Pilot | PENDING_INTEGRATION | 等待客户和门店参与 |
| G6 上线 | NOT_STARTED | 依赖 G4/G5、安全与上线审批 |

当前验证结论：`PROTOTYPE_READY / INTEGRATION_PENDING`。
