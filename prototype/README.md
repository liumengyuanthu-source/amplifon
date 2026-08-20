# Amplifon Phase 1 Integrated Prototype

交付日期：2026-08-20
交付范围：Phase 1 静态交互原型，包含 19 个会员小程序页面、10 个总部/门店 PC 运营页面、本地 mock runtime、验证脚本与截图证据。

## 演示入口

- 线上总入口：[GitHub Pages](https://liumengyuanthu-source.github.io/amplifon/)
- 线上手机首页：[0820 精修版移动端](https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html)
- 线上 PC 驾驶舱：[0820 精修版 PC](https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard.html)
- 总入口：[index.html](index.html)
- 会员小程序首页：[screens/home.html](screens/home.html)
- 总部运营驾驶舱：[screens/dashboard.html](screens/dashboard.html)
- 门店工作台：[screens/store-workbench.html](screens/store-workbench.html)

在 PC 浏览器访问移动页面时，页面会显示为居中的 390 x 844 手机演示框。可以用鼠标按住中部内容上下拖动，也可以使用滚轮、触控板和键盘滚动；顶部 Header 和底部导航保持固定。
在手机浏览器访问时，不显示外层手机框，使用系统原生手指滚动。

## 四条推荐演示路线

### 1. 会员主链

入口：[首页](screens/home.html)

推荐顺序：首页 -> [服务](screens/service.html) -> [寻找门店](screens/stores.html) -> [门店详情](screens/store-detail.html) -> [会员码](screens/code.html) -> [我的](screens/me.html) -> [我的产品](screens/products.html) -> [产品详情](screens/product-detail.html)。

可展示内容：会员身份、服务入口、门店信息、会员码本地演示二维码、个人中心和产品权益。

### 2. 转介绍链

入口：[复聪大使 R1](screens/r1.html)

推荐顺序：[R1 活动首页](screens/r1.html) -> [R2 邀请海报](screens/r2.html) -> [R3 好友进度](screens/r3.html) -> [R4 奖励记录](screens/r4.html)。

可展示内容：邀请海报、分享演示层、王阿姨进度 mock、积分与奖励 mock 文案。微信真实分享回调尚未生产联调。

### 3. 积分商城链

入口：[积分商城](screens/mall.html)

推荐顺序：[商城首页](screens/mall.html) -> [商品详情](screens/mall-product.html) -> [兑换确认](screens/mall-confirm.html) -> [收货地址](screens/mall-address.html)。

可展示内容：积分商品、兑换确认、地址填写和兑换结果 mock。真实库存、积分交易、支付或履约接口尚未生产联调。

### 4. 总部/门店 PC 链

入口：[总部运营驾驶舱](screens/dashboard.html)

推荐顺序：[总部驾驶舱](screens/dashboard.html) -> [门店驾驶舱](screens/dashboard_store.html) -> [复聪大使管理](screens/ambassadors.html) -> [奖励对账](screens/rewards.html) -> [异常处理](screens/exceptions.html) -> [门店工作台](screens/store-workbench.html)。

可展示内容：总部视角、门店视角、会员/大使/奖励/异常/报表类运营页面。PC 页面保持 1440px 桌面布局，不套手机框。

## Phase 1 边界

当前交付是客户可演示的静态原型，不是生产系统。以下项目均明确为生产联调待办：

- 鉴权：原型 mock 已覆盖，生产联调未执行。
- 会员/产品字段：原型 mock 已覆盖，生产联调未执行。
- 门店详情：原型 mock 已覆盖，生产联调未执行。
- 积分交易：原型 mock 已覆盖，生产联调未执行。
- 转介绍状态回传：原型 mock 已覆盖，生产联调未执行。
- 奖励发放：原型 mock 已覆盖，生产联调未执行。
- 埋点上报：原型 mock 已覆盖，生产联调未执行。
- 微信分享回调：原型 mock 已覆盖，生产联调未执行。
- 错误码：原型 mock 已覆盖，生产联调未执行。
- 数据权限：原型 mock 已覆盖，生产联调未执行。

电话、地图、微信分享、支付和后端接口均为演示交互或 mock 状态，不会对第三方发起真实调用。GitHub Pages Gate F 已于 2026-08-20 在线通过；该结论只覆盖公开静态原型，不代表生产集成完成。

## 验证材料

最新本地浏览器验证已覆盖默认 computed typography：核心正文与模块标题不小于 14px，紧凑/订单/Tab 标签不小于 12px，必需文案低于 12px 的审计结果为 0；默认与 125% 字体截图均已刷新。

- 原始验证输出：[artifacts/validation-output.txt](artifacts/validation-output.txt)
- Gate A-F 验证报告：[artifacts/verification-report.md](artifacts/verification-report.md)
- 设计规格公开副本：[docs/design-spec.md](docs/design-spec.md)
- 实施计划公开副本：[docs/implementation-plan.md](docs/implementation-plan.md)
- 截图目录：[artifacts/screenshots/](artifacts/screenshots/)
