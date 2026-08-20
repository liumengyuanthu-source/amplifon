# Amplifon Phase 1 Integrated Prototype Verification

验证时间：2026-08-20
验证范围：公开发布目录中的本地静态原型 `prototype/`。
总验证命令：`node prototype/tests/run-all.mjs`
总验证结果：退出码 0；Gate A-E 本地验证通过；Gate F GitHub Pages 尚未执行。

浏览器验证使用通过 `CHROME_BIN`、PATH 或运行时平台发现的 system Chrome/Chromium。浏览器验证需要允许自动化脚本启动浏览器，用于检查桌面手机框、拖动、移动视口、响应式几何和业务点击链；该权限仅用于本地原型验证。

## Gate A-E 结果表

| Gate | 覆盖范围 | 命令 | 退出码 | 关键计数 | 失败数 | 证据 |
| --- | --- | --- | ---: | --- | ---: | --- |
| Gate A 结构与范围 | 页面库存、本地资源、链接完整性、外部 URL | `node prototype/tests/validate-outbound-scanner.mjs`; `node prototype/tests/validate-inventory.mjs` | 0 / 0 | 19 个移动页；10 个 PC 页；272 个本地 href/src 引用；单/双引号及 JS/CSS 出站模式扫描 | 0 | [validation-output.txt](validation-output.txt) |
| Gate B 返回与固定结构 | 移动壳、返回目标、页面元数据、我的页可读性 | `node prototype/tests/validate-mobile-contract.mjs`; `node prototype/tests/validate-me-experience.mjs` | 0 / 0 | 19 个移动页；我的页 12 个模块；17 个 as-is 图标；6 个 fallback-only 模块 | 0 | [validation-output.txt](validation-output.txt) |
| Gate C PC 拖动与移动触摸 | 桌面 390 x 844 手机框、鼠标拖动、键盘/滚轮、移动原生模式、客服焦点与 manifest 类型门禁 | `node prototype/tests/validate-shell-runtime.mjs` | 0 | 桌面手机框 390 x 844；移动 390/430 原生模式；客服焦点闭环；仅 mobile manifest 启用舞台 | 0 | [validation-output.txt](validation-output.txt) |
| Gate D 业务点击链 | 首页、我的、转介绍、门店、商城与运行时 mock 链 | `node prototype/tests/validate-click-chains.mjs`; `node prototype/tests/validate-business-runtime.mjs` | 0 / 0 | 13 条必需点击边；会员/转介绍/商城/门店 runtime 链 | 0 | [validation-output.txt](validation-output.txt) |
| Gate E 可读性与视觉 | 默认 computed typography、390/430 移动视口、1440 PC 后台、125% 字体、截图 | `node prototype/tests/validate-responsive.mjs` | 0 | 核心正文/模块标题 >=14px；紧凑/订单/Tab >=12px；必需文案低于 12px 为 0；16 张截图 | 0 | [screenshots/](screenshots/) |

## 原始命令摘要

总验证输出记录在 [validation-output.txt](validation-output.txt)，最新结果包括：

- `validate-publication-safety.mjs`：PASS publication paths, commands, and browser discovery contain no local absolute literals；退出码 0。
- `validate-outbound-scanner.mjs`：PASS single/double quote HTML、JS network APIs 与 CSS outbound patterns；退出码 0。
- `validate-inventory.mjs`：PASS 19 mobile pages；PASS 10 PC pages；PASS mobile-before-dashboard entry order；PASS no missing local href/src（272）；broken local links 0；external URLs 0；退出码 0。
- `validate-mobile-contract.mjs`：PASS mobile shell contract；PASS fixed mobile backTarget map；PASS 19 mobile page metadata and singleton runtime references；退出码 0。
- `validate-me-experience.mjs`：PASS me page keeps 12 modules；PASS me page preserves 17 as-is icons；PASS me page removes module secondary captions；PASS me page annotates six fallback-only modules；退出码 0。
- `validate-click-chains.mjs`：PASS click-chain graph，13 required edges；PASS QR fallback contract for code.html and r2.html；退出码 0。
- `validate-shell-runtime.mjs`：PASS desktop frame 390x844；PASS pointer drag/click suppression/keyboard/wheel；PASS support dialog focus trap/invoker restore；PASS manifest kind gating；PASS mobile 390/430 native mode；退出码 0。
- `validate-responsive.mjs`：PASS default computed typography floors（core/module >=14px，compact/order/Tab >=12px，essential under-12 audit 0）；PASS 19 mobile pages at 390x844, 430x932, and desktop stage；PASS 10 PC pages at 1440x900；PASS default and 125% geometry；截图 16 张；退出码 0。
- `validate-business-runtime.mjs`：PASS home -> me and R1 -> R2 share sheet；PASS R1 -> R3 -> R4 with 王阿姨 and points/reward mock copy；PASS stores -> detail and mall -> product -> confirm -> address -> redemption result；PASS customer-service fallback remains demo-only；退出码 0。

## 截图证据

默认与 125% 字体截图共 16 张：

- [home-390x844-default.png](screenshots/home-390x844-default.png)
- [home-390x844-font-125.png](screenshots/home-390x844-font-125.png)
- [me-390x844-default.png](screenshots/me-390x844-default.png)
- [me-390x844-font-125.png](screenshots/me-390x844-font-125.png)
- [r1-390x844-default.png](screenshots/r1-390x844-default.png)
- [r1-390x844-font-125.png](screenshots/r1-390x844-font-125.png)
- [r2-390x844-default.png](screenshots/r2-390x844-default.png)
- [r2-390x844-font-125.png](screenshots/r2-390x844-font-125.png)
- [stores-390x844-default.png](screenshots/stores-390x844-default.png)
- [stores-390x844-font-125.png](screenshots/stores-390x844-font-125.png)
- [store-detail-390x844-default.png](screenshots/store-detail-390x844-default.png)
- [store-detail-390x844-font-125.png](screenshots/store-detail-390x844-font-125.png)
- [mall-confirm-390x844-default.png](screenshots/mall-confirm-390x844-default.png)
- [mall-confirm-390x844-font-125.png](screenshots/mall-confirm-390x844-font-125.png)
- [dashboard-1440x900-default.png](screenshots/dashboard-1440x900-default.png)
- [dashboard-1440x900-font-125.png](screenshots/dashboard-1440x900-font-125.png)

## 后端与 IT 联调状态

以下项目逐项状态如下：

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

电话、地图、微信分享、支付和后端接口没有标记为 PASS。当前验证只证明本地静态原型和 mock runtime 的演示链可运行；真实第三方能力与生产数据闭环需要进入后续集成 Gate。

## Gate F 状态

Gate F GitHub Pages 发布尚未执行，因此不标记为 PASS。需要公开 URL 可访问，并在线完成首页、我的、转介绍、门店、商城和 dashboard smoke test 后，才可关闭 Gate F。
