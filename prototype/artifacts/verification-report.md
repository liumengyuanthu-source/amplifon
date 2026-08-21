# Amplifon Phase 1 · Figma Section 1 Verification Report

版本：`figma-section1-v2026.08.22`
验证范围：`prototype/` 的公开静态原型、本地 mock runtime、文档、截图和本地预览。
当前资格：`LOCAL_PROTOTYPE_PASS / INTEGRATION_AND_GATE_G_PENDING`。
验证命令：`node prototype/tests/run-all.mjs`。最终 transcript：[validation-output.txt](validation-output.txt)。

## 当前结果

本报告随本次本地验证刷新；总验证链包含 17 个 validators，全部要求退出码 `0`。Figma Section 1 正式截图为 73 张，其中包含产品列表/详情的访客与会员双态、R1 会员态、R3 受邀态和 R4 奖励态；历史基线截图仍保留在同一目录用于审计，不计入本次 73 张口径。

| Gate | 本地覆盖与 validators | 状态 | 证据 / 口径 |
| --- | --- | --- | --- |
| Gate A · 发布安全与范围 | `validate-publication-safety.mjs`、`validate-outbound-scanner.mjs`、`validate-figma-source.mjs`、`validate-inventory.mjs` | LOCAL PASS | 无公开绝对路径、无外部网络资源；9 个语义资产、8 个 tokens、19 移动页、10 PC 页、351 本地引用、broken links 0、external URLs 0。 |
| Gate B · 身份、结构与可读性 | `validate-identity-states.mjs`、`validate-mobile-contract.mjs`、`validate-me-experience.mjs` | LOCAL PASS | GUEST / MEMBER / INVITEE；首页、隐私路由和 19 页移动壳；“我的”12 个模块和 private data gate。 |
| Gate C · 可操作性与点击链 | `validate-click-chains.mjs`、`validate-shell-runtime.mjs`、`validate-business-runtime.mjs` | LOCAL PASS | 19 条必需移动 click edges；PC 390 x 844 手机框、中部拖动、键盘/滚轮、400 焦点闭环；门店、听测、商城和客服 fallback 的本地运行链。 |
| Gate D · 响应式、商城与转介绍 | `validate-responsive.mjs`、`validate-figma-responsive.mjs`、`validate-commerce-runtime.mjs`、`validate-referral-runtime.mjs` | LOCAL PASS | 375 / 390 / 430、125% 字体、1440 x 900；商城 `1,260 -> 60`、防重放与余额不足；四种本地分享、受邀人绑定后继续听测，以及显式会员进度/奖励链相互隔离。 |
| Gate E · PC 数据范围与交付文档 | `validate-dashboard-drilldown.mjs`、`validate-delivery-docs.mjs`、`validate-final-cross-task.mjs` | LOCAL PASS | fresh public index 分别点击邀请人和受邀人路径；R2/R4 直达使用 MEMBER fixture，R4 对 GUEST/INVITEE 整页 gate；HQ 仅逐级 HQ → REGION_GROUP → REGION → CITY → STORE；canonical 徐汇 ID `STORE-XUHUI-001` 在移动、会员、推荐与 PC 一致。 |
| Gate F · 本地可交付入口 | `python3 -m http.server 8020 --directory prototype --bind 127.0.0.1` + HTTP / click smoke | 本次验证 | 根入口、三种身份首页、HQ/门店 PC 等关键本地 URL 返回 200；使用相对路径，适用于 file、local server 和 GitHub Pages。 |
| Gate G · 发布与真机 | GitHub Pages HTTP、线上 browser smoke、iOS 与 Android 记录 | 接口联调后验收 / PENDING | 不以历史线上结果替代当前版本；Task 12 需在发布后完成，未取得真机证据前不得标为 PASS。 |

## Validator 明细

| Validator | 本地状态 | 关键断言 |
| --- | --- | --- |
| `validate-publication-safety.mjs` | PASS | 稳定相对命令与路径；README / 报告带 Figma Section 1、fixture、边界和 Gate G。 |
| `validate-outbound-scanner.mjs` | PASS | HTML、JS、CSS 无出站资源和网络 API。 |
| `validate-figma-source.mjs` | PASS | 9 个本地语义资产、8 个 tokens、15 个 full-context frames、排除 stale appointment frame。 |
| `validate-identity-states.mjs` | PASS | identity v2、local-only analytics、三个 fixture、隐私状态与旧徐汇 ID 持久化 crosswalk。 |
| `validate-inventory.mjs` | PASS | 19 个移动页、10 个 PC 页、351 个本地引用、链接错误 0。 |
| `validate-mobile-contract.mjs` | PASS | 19 页移动 shell、固定 back target、单一 runtime 引用。 |
| `validate-me-experience.mjs` | PASS | 模块可读性、会员字段和私有入口 gate。 |
| `validate-click-chains.mjs` | PASS | 19 条必需边、QR fallback、R1–R4 local-only 契约。 |
| `validate-shell-runtime.mjs` | PASS | system Chrome 的 frame、拖动、焦点与移动原生模式。 |
| `validate-responsive.mjs` | PASS | 字号下限、19 个移动页面、10 个 PC 页面、默认 / 125% 16 张基线截图。 |
| `validate-figma-responsive.mjs` | PASS | Figma 主路线、375/390/430 与正式 73 张截图；明确覆盖产品双态及 R1/R3/R4。 |
| `validate-commerce-runtime.mjs` | PASS | 访客 gate、会员兑换幂等、低余额错误。 |
| `validate-referral-runtime.mjs` | PASS | 四种分享；受邀人绑定/本地听测与显式会员进度/单次奖励保持身份隔离。 |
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

浏览器 click smoke 覆盖：首页 → 门店 → 门店详情；首页 → 商城 → 商品 → 兑换确认 → 地址 → 兑换结果；邀请人 index → R1 → R2 与 R1 → R4；受邀人 index → R2 → R3 → 本地听测；HQ 逐级下钻及门店授权视角。所有页面和文档链接均使用相对路径。

## 范围与集成待办

首页不展示预约信息；预约、改约、预约同步、家庭协同、真实支付、真实分享、真实电话、真实地图、自动规则引擎和定期推送均不在本期。电话、地图、分享和支付为明确标识的本地演示，不对第三方发起调用。

以下事项只能标记为“接口联调后验收”，不能因本地 mock PASS 而转为生产 PASS：CRM/SCRM/YS/微信鉴权、会员/产品/门店字段、积分交易、转介绍状态回传、奖励发放、埋点上报、微信分享回调、错误码、组织数据权限、安全、SIT、UAT 与 Pilot。

Gate G 当前为 `PENDING`：当前版本尚未做 GitHub Pages 发布后的 HTTP / browser smoke，也尚无 iOS 与 Android 的设备、浏览器、时间、URL、结果和截图记录。

## 来源与复现

Figma Section 1 实现与视觉验证来源提交：`e186741`（Task 10 final visual evidence）；Task 11 本地交付来源提交：`9ac2d19`。验证 transcript 必须在最终提交前由 `node prototype/tests/run-all.mjs` 重刷；静态发布安全和格式检查须再运行 `git diff --check`。本报告不引用本机绝对路径、外部资源或凭据。
