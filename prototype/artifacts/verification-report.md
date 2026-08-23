# Amplifon Phase 1 · Figma Section 1 Verification Report

版本：`referral-appointment-entry-v2026.08.23`
验证范围：`prototype/` 的公开静态原型、本地 mock runtime、文档、截图和本地预览。
当前资格：`ONLINE_PAGES_PASS / IOS_ANDROID_AND_PRODUCTION_INTEGRATION_PENDING`。
验证命令：`node prototype/tests/run-all.mjs`。最终 transcript：[validation-output.txt](validation-output.txt)。

## 当前结果

本报告保留 2026-08-22 的发布归档，但该归档不是当前转介绍边界的验收依据。当前 R3/R4/预约入口的唯一事实是 **R3 BOUND → 门店列表 → 预约入口**：R4 停在 `BOUND`（李伯伯“已绑定 / 待测听”），不进入受邀人听力测试，也不产生后续阶段或奖励。历史基线截图仍只作审计保留。

| Gate | 本地覆盖与 validators | 状态 | 证据 / 口径 |
| --- | --- | --- | --- |
| Gate A · 发布安全与范围 | `validate-publication-safety.mjs`、`validate-outbound-scanner.mjs`、`validate-figma-source.mjs`、`validate-inventory.mjs` | LOCAL PASS | 无公开绝对路径、无外部网络资源；20 移动页、10 PC 页；R2/R3/R4/预约入口采用 USER_REFERENCE 而非 Figma。 |
| Gate B · 身份、结构与可读性 | `validate-identity-states.mjs`、`validate-mobile-contract.mjs`、`validate-me-experience.mjs` | LOCAL PASS | GUEST / MEMBER / INVITEE；首页、隐私路由和 20 页移动壳；“我的”保持 12 个服务模块，并新增仅会员可见的“我的推荐”进度入口。 |
| Gate C · 可操作性与点击链 | `validate-click-chains.mjs`、`validate-shell-runtime.mjs`、`validate-business-runtime.mjs` | LOCAL PASS | 20 条必需移动 click edges；PC 390 x 844 手机框、中部拖动、键盘/滚轮、400 焦点闭环；门店、听测、商城和客服 fallback 的本地运行链。 |
| Gate D · 响应式、商城与转介绍 | `validate-responsive.mjs`、`validate-figma-responsive.mjs`、`validate-commerce-runtime.mjs`、`validate-referral-runtime.mjs` | LOCAL PASS | 375 / 390 / 430、125% 字体、1440 x 900；商城 `2,680 -> 1,480`、防重放与余额不足；四种本地分享；R1 双 CTA、分享完成 CTA 和“我的推荐”均进入同一会员 R4，且即时反馈不遮挡 CTA、受邀人仍隔离。 |
| Gate E · PC 数据范围与交付文档 | `validate-dashboard-drilldown.mjs`、`validate-delivery-docs.mjs`、`validate-final-cross-task.mjs` | LOCAL PASS | 交付文档本地验证覆盖 R3 BOUND → 门店列表 → 预约入口；预约入口 page arrival 为 LOCAL PASS，生产接口/字段为 INTEGRATION REQUIRED，预约提交/同步为 OUT OF SCOPE。HQ 仅逐级 HQ → REGION_GROUP → REGION → CITY → STORE；canonical 徐汇 ID `STORE-XUHUI-001` 在移动、会员、推荐与 PC 一致。 |
| Gate F · 本地可交付入口 | `python3 -m http.server 8020 --directory prototype --bind 127.0.0.1` + HTTP / click smoke | 本次验证 | 根入口、三种身份首页、HQ/门店 PC 等关键本地 URL 返回 200；使用相对路径，适用于 file、local server 和 GitHub Pages。 |
| Gate G · 发布与真机 | GitHub Pages HTTP、线上 browser smoke、iOS 与 Android 记录 | ONLINE PAGES PASS / DEVICE PENDING | 推荐进度入口实现提交 `de36250` 已发布；关键页面 HTTP 200，线上 390 x 844 触摸模拟点击通过。iOS / Android 均待真机验收，因此 Gate G 整体仍为 `PENDING`。 |

## Task 12 线上发布证据

- 远端：`https://github.com/liumengyuanthu-source/amplifon.git`
- 首次发布来源提交：`6b3bae6745f857a0e4ddac4e89300cf7d60bffa5`
- 验收时间：`2026-08-22 06:42 CST (+0800)`
- 公开根入口：[Amplifon Phase 1 交付首页](https://liumengyuanthu-source.github.io/amplifon/)
- 公开原型目录：[Figma Section 1 原型目录](https://liumengyuanthu-source.github.io/amplifon/prototype/)
- 手机入口：[常规首页](https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html)
- PC 入口：[总部驾驶舱](https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard.html) · [门店驾驶舱](https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard_store.html)

Pages 首次轮询即出现功能发布 marker `Figma Section 1 · Phase 1 可点击原型 v2026.08.21`。根入口、`prototype/`、会员/游客/受邀人首页、R2 会员海报、R3 受邀落地、R4 会员进度、总部驾驶舱和门店驾驶舱共 10 个 URL 均返回 HTTP `200`；本证据提交把公开目录 marker 提升为 `figma-section1-v2026.08.22`，供第二次 push 后最终复核。

线上 Chrome 真实交互 smoke 结果：

| 场景 | 线上结果 | 关键证据 |
| --- | --- | --- |
| 三身份 | PASS | GUEST 显示“上善若水”、INVITEE 显示“李伯伯”，两者可见私有节点均为 0；MEMBER 显示“王阿姨”与会员等级。 |
| 共享壳层 | PASS | 中部真实滚动后 Header/Footer 几何保持不变；当前 tab 为 `home.html`；二级页返回成功。 |
| 会员码与 400 | PASS | 会员二维码可见；返回首页成功；400 弹层打开后焦点落在关闭按钮，关闭后焦点回到入口。 |
| 门店 / 详情 | PASS | `STORE-XUHUI-001` 设为服务门店后显示“未创建、确认或同步预约”；详情页继续声明“本期不新增预约”。 |
| 听力测试 | PASS | 真实完成三题，结果 `6 / 6`，保留“不构成医学诊断”边界。 |
| 产品隐私 / 会员 | PASS | GUEST 直达产品页无可见私有产品节点；MEMBER 可进入 `PRODUCT-DEMO-001` 详情，未知字段保持“待 IT 接口确认”。 |
| 积分商城 | PASS | 同一 `SKU-DRYBOX-001` / `1,200` 积分，实际点击完成 `2,680 → 1,480`，结果为本地演示订单 `ORDER-DEMO-001`。 |
| 四种分享 | PASS | `WECHAT_FRIEND`、`MOMENTS_POSTER`、`SAVE_POSTER`、`COPY_CODE` 均只记录本地意图；弹层可关闭。 |
| 推荐后查看进度 | PASS | R1“我的邀请进度”、R2 分享完成后“查看邀请进度”及“我的”→“我的推荐”均真实点击进入同一会员 R4；分享反馈不遮挡 CTA，GUEST 在“我的”不显示该入口。 |
| 受邀人绑定 | PASS | 后四位 `8826` 完成本地绑定，身份保持 INVITEE，完成态可见且无 R4 入口。 |
| R4 当前边界 | PASS | 当前本地证据仅为 `REF-DEMO-001` 的 BOUND：李伯伯“已绑定 / 待测听”，无人工推进或奖励写入。 |
| HQ / 门店权限 | PASS | HQ 严格 `HQ → REGION_GROUP → REGION → CITY → STORE` 下钻到 `STORE-XUHUI-001`；门店视角无总部入口、无组织下钻，并消费同一 BOUND 推荐记录。 |

物理设备记录：

| 平台 | 状态 | 说明 |
| --- | --- | --- |
| iOS | 待真机验收 | 当前环境无可用 iOS 物理设备；未伪造设备、浏览器、截图或 PASS。 |
| Android | 待真机验收 | 当前环境无可用 Android 物理设备；未伪造设备、浏览器、截图或 PASS。 |

## Validator 明细

| Validator | 本地状态 | 关键断言 |
| --- | --- | --- |
| `validate-publication-safety.mjs` | PASS | 稳定相对命令与路径；README / 报告带 Figma Section 1、fixture、边界和 Gate G。 |
| `validate-outbound-scanner.mjs` | PASS | HTML、JS、CSS 无出站资源和网络 API。 |
| `validate-figma-source.mjs` | PASS | 9 个本地语义资产、8 个 tokens、15 个 full-context frames、排除 stale appointment frame。 |
| `validate-identity-states.mjs` | PASS | identity v2、local-only analytics、三个 fixture、隐私状态与旧徐汇 ID 持久化 crosswalk。 |
| `validate-inventory.mjs` | PASS | 20 个移动页、10 个 PC 页、374 个本地引用、链接错误 0。 |
| `validate-mobile-contract.mjs` | PASS | 20 页移动 shell、固定 back target、单一 runtime 引用。 |
| `validate-me-experience.mjs` | PASS | 模块可读性、会员字段和私有入口 gate。 |
| `validate-click-chains.mjs` | PASS | 20 条必需边、QR fallback、R1–R4 local-only 契约。 |
| `validate-shell-runtime.mjs` | PASS | system Chrome 的 frame、拖动、焦点与移动原生模式。 |
| `validate-responsive.mjs` | PASS | 字号下限、20 个移动页面、10 个 PC 页面、默认 / 125% 基线截图。 |
| `validate-figma-responsive.mjs` | PASS | Figma 主路线、375/390/430 与正式 73 张截图；明确覆盖产品双态及 R1/R3/R4。 |
| `validate-commerce-runtime.mjs` | PASS | 访客 gate、会员兑换幂等、低余额错误。 |
| `validate-referral-appointment-runtime.mjs` | PASS | R3 BOUND → 门店列表 → 预约入口；三项 local camelCase 事件 payload、R4 BOUND、隐私隔离和 no-submit 边界。 |
| `validate-dashboard-drilldown.mjs` | PASS | HQ/门店授权、直接子级下钻和共享状态证据。 |
| `validate-business-runtime.mjs` | PASS | 首页到“我的”、门店、听测、商城、转介绍和本地 fallback。 |
| `validate-delivery-docs.mjs` | PASS | BRD、前后端契约、字段映射、测试用例、Figma 追溯五份 handoff 文档。 |
| `validate-final-cross-task.mjs` | PASS | fresh public index 的邀请人/受邀人双路径、R2/R4 deterministic direct route、R4 整页隐私、产品隐私、层级源、canonical 门店 ID 与六项可访问性/文档修复的跨任务闭环。 |

## 本地预览与烟测

启动命令（仓库根目录）：

```sh
python3 -m http.server 8020 --directory prototype --bind 127.0.0.1
```

至少检查以下 URL 均为 HTTP `200`：

- `http://127.0.0.1:8020/`
- `http://127.0.0.1:8020/screens/home.html`
- `http://127.0.0.1:8020/screens/home.html?identity=guest`
- `http://127.0.0.1:8020/screens/home.html?identity=member`
- `http://127.0.0.1:8020/screens/home.html?identity=invitee`
- `http://127.0.0.1:8020/screens/dashboard.html`
- `http://127.0.0.1:8020/screens/dashboard_store.html`

浏览器 click smoke 覆盖：首页 → 门店 → 门店详情；首页 → 商城 → 商品 → 兑换确认 → 地址 → 兑换结果；邀请人 index → R1 → R2 与 R1 → R4；受邀人 index → R2 → R3 → 门店列表 → 预约入口（停止，不提交）；HQ 逐级下钻及门店授权视角。所有页面和文档链接均使用相对路径。

## Referral appointment-entry handoff evidence (2026-08-23)

`node prototype/tests/validate-delivery-docs.mjs`、`node prototype/tests/validate-figma-source.mjs` 和 `node prototype/tests/validate-inventory.mjs` 的本地证据只支持以下分类：

| Handoff item | Classification | Evidence / remaining condition |
|---|---|---|
| R3 BOUND → 门店列表 → 预约入口 page arrival | LOCAL PASS | 本地 routes、selectors、DemoStore context and event inventory validator evidence; no production success claim |
| 预约入口 display-only existing-flow fields | INTEGRATION REQUIRED | production appointment interface/field evidence, auth, SoT, masking and empty/error samples are owned by Amplifon IT |
| 预约提交/同步 | OUT OF SCOPE | no appointment entity, ID, write state/field/event/API; confirm control only gives boundary feedback |

## 范围与集成待办

首页不展示预约信息；转介绍可到达既有预约入口，但预约提交、确认、取消、改期和预约同步均不在本期。家庭协同、真实支付、真实分享、真实电话、真实地图、自动规则引擎和定期推送均不在本期。电话、地图、分享和支付为明确标识的本地演示，不对第三方发起调用。

以下事项只能标记为“接口联调后验收”，不能因本地 mock PASS 而转为生产 PASS：CRM/SCRM/YS/微信鉴权、会员/产品/门店字段、积分交易、转介绍状态回传、奖励发放、埋点上报、微信分享回调、错误码、组织数据权限、安全、SIT、UAT 与 Pilot。

Gate G 当前为 `ONLINE PAGES PASS / DEVICE PENDING`：GitHub Pages HTTP 与线上浏览器 smoke 已完成；iOS 与 Android 的设备、浏览器、时间、URL、结果和截图记录仍缺失，因此 Gate G 整体保持 `PENDING`。

## 来源与复现

Figma Section 1 实现与视觉验证来源提交：`e186741`（Task 10 final visual evidence）；Task 11 本地交付来源提交：`9ac2d19`；Task 12 线上功能验收来源提交：`6b3bae6`；推荐进度入口实现与线上点击来源提交：`de36250`。发布前 fresh `node prototype/tests/run-all.mjs` 为 18/18、总退出码 `0`；证据提交前静态发布安全与 `git diff --check` 均需保持通过。本报告不引用本机绝对路径、临时资源或凭据；生产集成仍待客户侧接口、权限、安全、SIT、UAT 与 Pilot 证据。
