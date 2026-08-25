# Amplifon Phase 1 Kimi 0820 移动体验整合设计规格

日期：2026-08-20
状态：客户交付公开副本

## 1. 背景与设计结论

整合版本以 Kimi 0820 为底版，不覆盖历史原型。公开发布目录为 `prototype/`，将 Kimi 的移动适配、信息层级、运营后台与演示数据作为主体，同时吸收旧版仍有价值的演示能力。

## 2. 用户目标

### 移动端

用户使用手机浏览器打开公开链接后，可以像 Figma Prototype 一样依次点击完成 Phase 1 主要流程：

- 首页与既有服务入口；
- 会员码、会员权益、积分及积分商城；
- 寻找门店、门店详情、拨号与地图导航演示；
- 听力测试；
- 转介绍 R1-R4，包括生成海报、分享、进度、奖励记录；
- “我的”及个人中心功能入口。

### PC 浏览器

访问移动页面时，PC 端展示居中的 390 x 844 手机演示框：

- 顶部 Header 固定；
- 底部 Tabbar 或页面级固定操作条固定；
- 中部内容通过滚轮、触控板或按住鼠标上下拖动；
- 鼠标状态显示 `grab` / `grabbing`；
- 拖动只改变中部内容的 `scrollTop`，不会移动 Header、底栏或整个手机框。

访问总部/门店 PC 后台页面时，保持 1440px 桌面后台布局，不套手机框，也不启用手机拖动行为。

## 3. 页面范围

移动页面 20 个：`home`、`service`、`code`、`benefits`、`me`、`points`、`hearing-test`、`stores`、`store-detail`、`appointment`、`mall`、`mall-product`、`mall-confirm`、`mall-address`、`products`、`product-detail`、`r1`、`r2`、`r3`、`r4`。

PC 页面 10 个：`dashboard`、`dashboard_store`、`analytics`、`members`、`ambassadors`、`rewards`、`rules`、`reports`、`exceptions`、`store-workbench`。

除转介绍上下文的 `appointment.html` 入口外，本次不新增业务页面；重点是统一既有页面的体验壳、返回逻辑、可读性和跨端演示行为。

## 4. 设计取舍

从 Kimi 0820 保留：

- 首页更加紧凑的纵向节奏；
- 转介绍 R1 的奖励结构、主 CTA 和进度入口；
- 移动端固定底部导航及安全区处理；
- 总部/门店双视角经营 Dashboard，总部通过右侧“总部 → 大区 → 城市 → 门店”四级 Tab 切换组织范围；
- 微信 We分析原生小程序监测能力示意，不重复建设分析 Dashboard；
- 群脉 SCRM 推荐与绑定、积分与奖励、会员与等级演示模块；
- 报告中心按组织/时间/活动/指标生成 Excel；规则与异常仅 IT 授权角色；复聪大使迁移仅保留历史报告说明；
- 统一的演示数据和 mock runtime。

从旧版恢复或强化：

- 右侧悬浮 400 客服入口；
- 明确的返回入口和确定性 fallback；
- 对不在 Phase 1 的能力统一引导“联系门店 / 400 客服”；
- 原有页面中仍有效的业务说明与点击链。

不进入客户演示主视图：

- 开发调试状态切换条；
- 内部设计说明；
- 仅用于开发解释的待确认小字堆叠；
- 过小且对用户决策无帮助的二级说明。

## 5. 移动体验架构

20 个移动页面统一为三段结构：

1. `app-header`：状态栏、返回按钮、页面标题和必要的右侧动作；
2. `app-scroll`：唯一可滚动区域，承载页面主体内容；
3. `app-footer`：主 Tabbar 或页面级固定操作条。

页面使用 `100dvh`，避免浏览器地址栏变化造成底部菜单被遮挡。Header 与 Footer 不参与内容滚动。滚动区通过 `min-height: 0`、`overflow-y: auto` 和安全区 padding 保证完整内容可达。

桌面精细指针环境启用 `prototype-stage`：

- 手机框尺寸 390 x 844；
- 支持滚轮与触控板；
- 鼠标拖动中部滚动区；
- 拖动距离不足点击阈值时，原点击继续生效；
- 超过阈值时抑制误点击；
- 不阻止按钮、链接、输入框、选择器等控件的正常操作；
- 支持键盘 PageUp、PageDown、Home、End。

移动端通过 `pointer: coarse` 或窄屏判断关闭拖动增强，使用原生触摸滚动。

## 6. Header 与返回契约

每个移动页面必须有可见返回按钮，点击区域不少于 44 x 44px。返回策略：

1. 有同源内部历史记录时执行 `history.back()`；
2. 无有效历史时读取页面的 `data-back-target`；
3. 仍无目标时回到 `home.html`；
4. 首页 fallback 回到原型演示目录 `../index.html`。

每个页面在 `<body>` 上声明：

- `data-page-title`：Header 显示文案；
- `data-back-target`：确定性 fallback；
- `data-screen-id`：保留追溯标识。

## 7. 底部导航、客服与可读性

- 五个一级 Tab 保持：首页、服务、会员码、权益、我的；
- Tabbar 固定并适配 `safe-area-inset-bottom`；
- 详情页如存在固定购买/兑换操作条，不与 Tabbar 同时占据底部；
- 中部内容底部 padding 等于实际底栏高度加安全区；
- 所有主点击区域不少于 44 x 44px。

全局悬浮 400 客服按钮位于右侧、底部导航上方，不遮挡主 CTA、返回按钮、Tabbar 或正文。点击打开演示确认层，提供“拨打 400”和“查找门店”；原型不真实发起电话。

“我的”页面删除 12 个功能宫格中的小号二级说明，宫格只保留图标与主标题。订单状态保留业务标签，并在 125% 字体缩放下不截断。

## 8. 交互与状态数据

`demo-store.js`、`mock-api.js`、`contracts.js` 作为演示状态来源。统一体验壳只负责页面导航、返回、PC 拖动、Header/Footer 固定、400 客服演示层和跨页面共享的响应式行为。

体验壳不得改变积分、转介绍关系或会员状态。业务状态仍由 mock runtime 管理，避免视觉层和业务层耦合。

## 9. 错误与边界处理

- 页面资源缺失时，不静默展示破图；
- 返回目标不存在时回到首页；
- PC 拖动过程发生 pointer cancel 时必须恢复正常光标；
- 固定 Header/Footer 不得遮挡弹层焦点或底部按钮；
- 125% 字体缩放、390 x 844、430 x 932 和桌面 1440 x 900 均不得出现横向溢出；
- 外部 API、电话、地图与微信分享仅演示，不对第三方发起真实操作。

## 9.1 转介绍旧版 UI 与预约入口增补（2026-08-23）

- R2、R3、R4 和 `appointment.html` 视觉来源为用户提供的四张参考截图，不是 Figma 节点；追溯在 `figma-traceability.md` 中以 `USER_REFERENCE` 标识。
- 链路为 **R3 BOUND → 门店列表 → 预约入口**。R3 授权仅推进 `VIEWED → AUTHORIZED → BOUND`；选择门店仅透传 `referral_id`、`invitee_lead_id`、`store_id`、`source=referral` 和 `identity_mode`。
- 预约入口是现有流程的 display-only 入口：门店、姓名、脱敏手机号、日期、时间、服务人员均需 IT 提供现有接口/字段证据。到达页面可记录本地 `appointment_page_view`，但不表示生产上报或预约成功。
- 预约提交/同步：OUT OF SCOPE。确认按钮仅显示边界反馈；不创建预约实体、ID、状态、写字段、API 或 submit/confirmed/synced event。
- R4 在 `BOUND` 显示唯一当前记录“李伯伯 · 已绑定 / 待测听”；为还原用户确认的三卡片参考稿，补 2 条明确标识“历史演示”的视觉样例。历史样例不写 DemoStore、不进入 PC 指标、不代表接口事实；页面必须显示 SCRM／IT 数据边界说明。不得人工推进当前记录的 ARRIVED、TESTED、PURCHASED 或奖励。

## 10. 验证 Gate

- Gate A 结构与范围：20 个移动页面、10 个 PC 页面、本地资源和链接完整性。
- Gate B 返回与固定结构：移动页面元数据、返回控件、Header/Footer 固定和我的页可读性。
- Gate C PC 拖动与移动触摸：桌面手机框拖动、滚轮、键盘、移动原生滚动和 PC 后台隔离。
- Gate D 业务点击链：首页、我的、转介绍、商城、门店等主要演示链。
- Gate E 可读性与视觉：125% 字体、响应式几何、截图复核。
- Gate F 发布：GitHub Pages 公开链接和线上 smoke test。Gate F 尚未执行。

## 11. 本次明确不做

- 真实后端接口接入；
- 真实电话、地图、微信分享或支付；
- 预约提交、确认、取消、改期、持久化或同步；
- 家庭协同；
- 生产数据、账号权限与隐私合规的最终实现；
- PC 后台生产化开发。

这些能力继续通过接口清单、字段文档和演示状态表达，不在当前静态原型中伪装为已完成。
