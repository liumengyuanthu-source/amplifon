# Amplifon Phase 1 · Figma Section 1 Integrated Prototype

版本：`figma-section1-v2026.08.22`
交付范围：20 个会员小程序页面、10 个总部/门店 PC 运营页面、本地 mock runtime、五份 Phase 1 handoff 文档、73 张 Figma Section 1 验收截图与可重跑验证 transcript。

## 线上验收（2026-08-22）

- 公开目录：[prototype/](index.html)
- 手机入口：[推荐有礼演示](screens/r1.html?identity=member)
- PC 入口：[总部驾驶舱](screens/dashboard.html) · [门店驾驶舱](screens/dashboard_store.html)
- 线上功能验收来源提交：`6b3bae6745f857a0e4ddac4e89300cf7d60bffa5`
- 验收时间：`2026-08-22 06:42 CST (+0800)`
- GitHub Pages：首次功能发布 marker 为 `figma-section1-v2026.08.21`；根入口、`prototype/`、三身份首页、R2、R3、R4、总部与门店驾驶舱共 10 个 URL 均为 HTTP `200`。本证据提交将公开目录 marker 提升为 `figma-section1-v2026.08.22`，并在第二次 push 后执行最终复核。
- 线上 Chrome smoke：三身份隐私、固定 Header/Footer、滚动与返回、会员码、400 弹层、门店/详情、三题听测、产品访客/会员双态、商城 `2,680 → 1,480`、四种本地分享、受邀人绑定、R4 `+500` 奖励、HQ 四级组织 Tab 与门店权限锁均通过。

当前状态为 `ONLINE_PAGES_PASS / IOS_ANDROID_DEVICE_PENDING / PRODUCTION_INTEGRATION_PENDING`。iOS 与 Android 物理设备不可用，两个设备行继续标记“待真机验收”，因此 Gate G 整体仍为 `PENDING`，不能表述为生产验收完成。

## 本地预览（无需安装项目依赖）

从仓库根目录执行：

```sh
python3 -m http.server 8020 --directory prototype --bind 127.0.0.1
```

浏览器打开 `http://127.0.0.1:8020/`。该命令只使用系统自带 Python，不依赖 npm、CDN 或生产 API；端口固定为 `8020`。停止服务请在同一终端按 `Ctrl+C`。

## 演示入口

- [本地交付目录](index.html)（移动入口在前，PC 入口在后）
- [移动端常规首页](screens/home.html)
- [首次进入 · 上善若水](screens/home.html?identity=guest)（GUEST fixture）
- [已绑定会员 · 王阿姨](screens/home.html?identity=member)（MEMBER fixture）
- [受邀新客](screens/home.html?identity=invitee)（INVITEE fixture）
- [PC 总部驾驶舱](screens/dashboard.html)
- [PC 门店驾驶舱](screens/dashboard_store.html)
- [门店工作台](screens/store-workbench.html)

在 PC 浏览器访问移动页面时，页面显示为居中的 390 x 844 手机演示框。可以用鼠标按住中部内容上下拖动，也可以使用滚轮、触控板和键盘滚动；顶部 Header 和底部导航保持固定。在手机浏览器访问时，不显示外层手机框，使用系统原生手指滚动。

## 四条推荐演示路线

### 1. 会员主链

入口：[首页](screens/home.html)

推荐顺序：首页 → [服务](screens/service.html) → [寻找门店](screens/stores.html) → [门店详情](screens/store-detail.html) → [会员码](screens/code.html) → [我的](screens/me.html) → [我的产品](screens/products.html) → [产品详情](screens/product-detail.html)。

### 2. 转介绍双路径

公开主线从 [R1 会员推荐首页](screens/r1.html?identity=member) 开始：王阿姨 → [R2 会员邀请海报](screens/r2.html?identity=member) → 分享；受邀人从 [R3 受邀好友打开](screens/r3.html?invitee=1) 接受邀请后进入 [门店列表](screens/stores.html?flow=referral&invitee=LEAD-DEMO-001)，选择徐汇门店到达 [门店预约](screens/appointment.html?flow=referral&store=STORE-XUHUI-001&invitee=LEAD-DEMO-001)，演示在此停止，不提交预约。

演示视角切回王阿姨后查看 [R4 会员邀请进度](screens/r4.html?identity=member)，再继续 [服务](screens/service.html?identity=member) → [权益](screens/benefits.html?identity=member) → [积分明细](screens/points.html?identity=member) → [积分商城](screens/mall.html?identity=member)。受邀人不进入会员私有的 R4 页面；PC 运营后台保持独立链路。

### 3. 积分商城链

入口：[积分商城](screens/mall.html)

推荐顺序：[商城首页](screens/mall.html) → [商品详情](screens/mall-product.html) → [兑换确认](screens/mall-confirm.html) → [收货地址](screens/mall-address.html)。本地演示可验证余额 `2,680 → 1,480`；库存、积分交易、支付与履约仍需接口联调。

### 4. 总部/门店 PC 链

入口：[总部运营驾驶舱](screens/dashboard.html)

推荐顺序：[总部驾驶舱](screens/dashboard.html) → [门店驾驶舱](screens/dashboard_store.html) → [复聪大使管理](screens/ambassadors.html) → [奖励对账](screens/rewards.html) → [异常处理](screens/exceptions.html) → [门店工作台](screens/store-workbench.html)。PC 页面保持 1440px 桌面布局，不套手机框。

## 设备与运行说明

移动设计基准为 375px；已在 375 x 812、390 x 844、430 x 932 及 125% 字体缩放下验证。GitHub Pages 线上 Chrome smoke 已完成；iOS / Android 真机记录仍属于 Gate G 待办，不能用桌面线上浏览器 PASS 替代。

## Phase 1 边界

- 首页不展示预约信息；预约、改约与预约同步均不在本期。
- 家庭协同、真实支付、真实分享、真实电话、真实地图、自动规则引擎与定期推送均不在本期。
- 鉴权、会员/产品字段、门店详情、积分交易、转介绍回传、奖励发放、埋点、微信分享回调、错误码与数据权限均为本地 mock；均须接口联调后验收。

电话、地图、微信分享、支付和后端接口均为演示交互或 mock 状态，不会对第三方发起真实调用。本地 Gate 通过不表示 CRM/SCRM/YS/微信、组织权限、SIT、UAT 或 Pilot 已完成。

## 验证材料

最新本地浏览器验证覆盖正文/模块字号、移动三档视口、125% 字体、产品列表/详情访客与会员双态、商城 `2,680 → 1,480`、R1 会员入口、R3 受邀绑定、R4 动态进度、HQ 四级组织 Tab 与门店授权范围。完整命令、每个 validator 的状态、截图口径和 Gate G 待办见验证报告。

- [验证 transcript](artifacts/validation-output.txt)
- [当前验证报告](artifacts/verification-report.md)
- [Figma Section 1 设计规格](docs/figma-section1-integration-design.md)
- [当前实施计划](docs/implementation-plan.md)
- [BRD Phase 1](docs/brd-phase1.md)
- [前后端契约](docs/frontend-backend-contract.md)
- [字段映射](docs/field-mapping.md)
- [测试用例](docs/test-cases.md)
- [Figma 追溯矩阵](docs/figma-traceability.md)
- [73 张正式截图目录](artifacts/screenshots/)
