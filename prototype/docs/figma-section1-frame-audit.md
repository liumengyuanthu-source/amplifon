# Figma Section 1 逐图校准台账

本台账以 Figma `2026打标合集 / Section 1`（节点 `2813:4527`）和本地留存的 `outputs/figma-section1-20260821/section1-overview.png` 为唯一视觉基线。交互原型可以用本地 DemoStore 补足状态，但不得自行改变页面层级、文案、图标语义和信息密度。

## 校准规则

- 先逐图还原默认态，再验证身份态、弹层态和业务完成态。
- 移动端以 375px 为主基线，同时验收 390px、430px；关键页面补 125% 字体。
- 固定头部、底部五 Tab、400 悬浮按钮和单一滚动区必须按真机行为校验。
- Phase 1 没有门店预约同步；任何无接口能力均引导联系门店或拨打 400。
- 页面显示值必须来自 DemoStore 或明确的展示规则，不得在同一场景维护第二套事实。

## 21 张图逐图状态

| 顺序 | 页面 / 状态 | Figma 节点 | HTML | 当前结论 | 下一步验收重点 |
|---:|---|---|---|---|---|
| 01 | 会员首页 | `2801:24` | `screens/home.html?identity=member` | GREEN · 2026-08-22 | 375/390/430、125%、状态栏、Logo、问候、门店卡、推荐三指标、积分、400、五 Tab |
| 02 | 服务与听力 | `2807:2374` | `screens/service.html?identity=member` | GREEN · 2026-08-22 | 模块顺序、卡片高度、二级文案、门店引导 |
| 03 | 会员码 | `2807:2957` | `screens/code.html?identity=member` | GREEN · 2026-08-22 | 会员信息、二维码、返回路径、底部 Tab |
| 04 | 权益 | `2813:3301` | `screens/benefits.html?identity=member` | GREEN · 2026-08-22 | 权益卡层级、积分信息、可用/不可用状态 |
| 05 | 我的 | `2815:4562` | `screens/me.html?identity=member` | GREEN · 2026-08-22 | 订单区、12 个模块、图标、公共/会员权限 |
| 06 | 积分明细 | `2827:762` | `screens/points.html?identity=member` | GREEN · 2026-08-22 | 余额、到期提醒、流水语义、推荐奖励 |
| 07 | 听力测试 | `2827:96` | `screens/hearing-test.html` | GREEN · 2026-08-22 | 3 题流程、结果、免责声明、门店 CTA |
| 08 | 寻找门店 | `2827:1315` | `screens/stores.html` | GREEN · 2026-08-22 | 城市切换、排序、门店卡、电话/选择/详情 |
| 09 | 门店详情 | `2827:2019` | `screens/store-detail.html` | GREEN · 2026-08-22 | 联系门店、地图意图、无预约入口 |
| 10 | 积分商城 | `2829:2993` | `screens/mall.html?identity=member` | GREEN · 2026-08-22 | 余额、商品卡、会员权限、库存待确认 |
| 11 | 商品详情 | `2829:2523` | `screens/mall-product.html?identity=member` | GREEN · 2026-08-22 | 商品信息、兑换 CTA、积分不足态 |
| 12 | 兑换确认 | `2831:3375` | `screens/mall-confirm.html?identity=member` | GREEN · 2026-08-22 | 地址、余额前后、幂等提交、确认态 |
| 13 | 收货地址 | `2831:3704` | `screens/mall-address.html?identity=member` | GREEN · 2026-08-22 | 脱敏地址、返回确认页、非会员保护 |
| 14 | 我的产品 | `2835:4070` | `screens/products.html?identity=member` | GREEN · 2026-08-22 | 产品卡、会员权限、详情入口 |
| 15 | 产品详情 | `2835:4633` | `screens/product-detail.html?identity=member` | GREEN · 2026-08-22 | 产品字段、服务 CTA、IT 待提供字段 |
| 16 | R1 推荐首页 | `2835:4904` | `screens/r1.html?identity=member` | GREEN · 2026-08-22 | 邀请人身份、规则说明、海报/进度分叉 |
| 17 | R2 邀请海报 | `2838:5624` | `screens/r2.html?identity=member` | GREEN · 2026-08-22 | 海报比例、三利益点、四种分享方式、关闭返回 |
| 18 | R3 受邀落地 | `2844:86` | `screens/r3.html?identity=invitee` | GREEN · 2026-08-22 | 上善若水/李伯伯、一键授权失败回退验证码、绑定后去听力测试 |
| 19 | R4 推荐进度 | `2844:711` | `screens/r4.html?identity=member` | GREEN · 2026-08-22 | 单一记录、阶段推进、+500 奖励、前后台一致 |
| 20 | 总部 PC 看板 | `2851:1961` | `screens/dashboard.html` | GREEN · 2026-08-22 | 5 级下钻、KPI/漏斗/证据同范围、无跳级 |
| 21 | 门店 PC 看板 | `2851:2695` | `screens/dashboard_store.html` | GREEN · 2026-08-22 | 单门店权限、无总部入口、推荐/奖励证据同步 |

PC 看板沿用 Section 1 的双视角信息架构和版式，但数值由当前 DemoStore 与权限范围实时计算，不复制 Figma 旧稿中的静态样例数字；这是为保证 R4、积分流水和门店证据只有一个事实源。

## 首页首轮差异与关闭状态

| 区域 | Figma Section 1 | 当前偏差 | 验收结论 |
|---|---|---|---|
| 顶部 | iOS 状态栏 + 大留白 Logo | 出现返回按钮、问号按钮，Logo 区过矮 | CLOSED：一级 Tab 不显示重复返回；Logo 与状态栏已重建 |
| 问候 | `上午好，王阿姨` | `您好，王阿姨`，且带会员等级 | CLOSED：会员态严格显示 `上午好，王阿姨` |
| 服务卡 | 两行标题 + `查看门店` | 多出解释段落、比例和高度错误 | CLOSED：按 Figma 图片裁切、两行标题和红色 CTA 重建 |
| 推荐卡 | 标题、礼物图形、三档指标、海报 CTA | 只有一段说明和单一 CTA | CLOSED：礼物图标、三指标和白色海报 CTA 已齐全 |
| 积分卡 | `2,680` + `500分 · 30天后到期` | `1,260` + `查看明细` | CLOSED：展示基线统一为 `2,680`，到期标签完整 |
| 400 | 右下黑色电话图标按钮 | 共享控件曾显示文本 `400` | CLOSED：只显示电话 SVG；弹层、焦点恢复和安全滚动区已验收 |
| 底栏 | 5 个 SVG Tab，中间会员码凸起 | 结构已有，但需按 Figma 比例、颜色、间距重校 | CLOSED：19 个移动页面均使用 5 个 SVG Tab，顺序与文案固定 |

`首页-2 / 2807:1892` 含预约信息，不进入 Phase 1 主链，因为本期门店预约无法同步到小程序。

## 2026-08-22 最终验收证据

- Figma 视觉矩阵：19 个移动页面覆盖 375×812、390×844、430×932、桌面 390×844 舞台和 125% 字体；正式截图 73 张。
- 交互与可用性：单一滚动区、固定 Header/Footer、五 Tab、二级页 44px 返回键、52px 400 电话、主 CTA ≥44px；无横向溢出。
- 业务状态：GUEST / MEMBER / INVITEE 隐私隔离；商城幂等兑换；R1–R4 四分享与 +500 奖励；总部五级下钻与门店锁定。
- 数据边界：Phase 1 不显示预约；未知产品、门店、库存和接口字段继续标记 `待 IT 接口确认`。
- 人工逐图复核：移动端 01–19 和 PC 20–21 均已按本表检查；PC 数值坚持使用 DemoStore 单一事实源，不复制 Figma 静态样例数值。
