# Amplifon Phase 1 Figma Section 1 实施与交付计划

版本：`figma-section1-v2026.08.21`
状态：本地交付已验证；接口联调与 Gate G 真机/发布验收待完成

## 目标

以 Figma Section 1 为视觉事实源，交付可在手机和 PC 浏览器演示的 Phase 1 整合原型，并为后续 GitHub Pages 发布准备公开交付材料。

## 架构

公开发布目录为 `prototype/`。移动页面通过共享 `prototype-shell.css` 和 `prototype-shell.js` 获得固定 Header、唯一滚动区、固定底栏、返回、400 客服与 PC 鼠标拖动；现有业务状态由 `demo-store.js`、`mock-api.js` 和 referral runtime 管理，PC 后台不加载移动壳层。

技术栈：静态 HTML5、CSS3、原生 JavaScript、Node.js 静态验证器、Chrome DevTools Protocol 浏览器验证、GitHub Pages。

## 全局约束

- 公开发布目录固定为 `prototype/`。
- 移动页面固定为 20 个，PC 页面固定为 10 个；转介绍预约入口计入当前页面清单。
- Figma 移动设计基准为 375px；桌面移动演示框为 390 x 844；已验证 375 x 812、390 x 844、430 x 932、125% 字体及 1440 x 900 PC 后台。
- 所有移动页面必须提供可见、语义化且点击区域至少 44 x 44px 的返回按钮。
- 核心正文不小于 14px；必要紧凑标签不小于 12px；125% 字体缩放不得遮挡关键操作。
- Phase 1 不实现真实后端、真实电话、真实地图、真实微信分享、真实支付、门店预约、家庭协同或 PC 后台生产化。
- 400 客服、门店联系、地图、分享和支付均为明确标注的演示交互，不发起第三方请求。
- 公开仓库只包含本原型、设计说明与验证证据，不包含商业源文件或访问凭据。

## 交付结构

```text
prototype/
├── index.html
├── assets/
│   └── demo-qr.svg
├── screens/
│   ├── 20 mobile pages
│   └── 10 pc pages
├── shared/
│   ├── prototype-shell.css
│   ├── prototype-shell.js
│   ├── page-manifest.js
│   └── runtime files
├── tests/
│   ├── validate-inventory.mjs
│   ├── validate-mobile-contract.mjs
│   ├── validate-click-chains.mjs
│   ├── validate-shell-runtime.mjs
│   ├── validate-responsive.mjs
│   ├── validate-business-runtime.mjs
│   └── run-all.mjs
├── artifacts/
│   ├── validation-output.txt
│   ├── screenshots/
│   └── verification-report.md
├── docs/
│   ├── design-spec.md
│   └── implementation-plan.md
└── README.md
```

## 当前交付状态（Figma Section 1）

- 公开入口为 `prototype/index.html`：可直接进入常规首页、GUEST（上善若水）、MEMBER（王阿姨）、INVITEE、HQ 与门店 PC 驾驶舱。
- 20 个移动页、10 个 PC 页、完整 20 条移动 click chain、五份 handoff 文档和 73 张正式 Figma Section 1 截图均由本地验证器覆盖。
- 首页不展示预约信息；预约、家庭协同与定期推送不进入本期演示。真实电话、地图、支付、分享与后端接口同样不在本地原型范围。
- 本地预览使用 `python3 -m http.server 8020 --directory prototype --bind 127.0.0.1`；发布前必须重跑 `node prototype/tests/run-all.mjs`。
- 本地 Gate 通过后，CRM/SCRM/YS/微信、积分、权限、安全、SIT、UAT、Pilot 和 iOS/Android 真机仍须接口联调后验收。

## 里程碑 1：建立正式基线与页面清单

建立独立正式版本，保留历史原型作为审计证据。正式版本包含 20 个移动页、10 个 PC 页、本地二维码资源和页面清单。

验收标准：

- 20 个移动页面存在；
- 10 个 PC 页面存在；
- 会员码和邀请海报二维码使用本地资源；
- 所有本地 `href` / `src` 指向存在；
- 外部 URL 计数为 0。

## 里程碑 2：统一移动壳与返回契约

移动页统一使用三段结构：`app-header`、`app-scroll`、`app-footer`。所有页面声明标题、返回目标和 screen id。返回逻辑优先使用有效历史，否则使用确定性 fallback。

验收标准：

- 20 个移动页都加载单一壳层；
- 每页具备返回按钮和返回目标；
- Header/Footer 固定，不随内容滚动；
- 正文可滚动到末尾且不被底栏遮挡。

## 里程碑 3：优化“我的”页面可读性

删除个人中心宫格的小号二级说明和内部设计说明，保留 as-is 图标语言。Phase 1 外入口统一通过人工服务 fallback 表达。

验收标准：

- “我的”页面保留 12 个模块；
- 保留 17 个 as-is 图标；
- 删除模块二级说明；
- 标注 6 个 fallback-only 模块。

## 里程碑 4：恢复客服、二维码和业务点击链

补齐首页、转介绍、门店、商城等主链路的显式导航。共享壳层注入 400 客服演示层，拨打电话仅显示演示提示，不使用 `tel:`。会员码和邀请海报统一使用本地演示二维码。

验收标准：

- 首页、我的、转介绍、门店、商城主链路可点击；
- 20 条必需点击边通过；
- 会员码和邀请海报二维码有本地 fallback；
- 电话、地图、微信分享仍为演示，不发起真实第三方调用。

## 里程碑 5：实现 PC 手机框拖动与移动原生滚动

PC 精细指针环境展示 390 x 844 手机演示框，支持鼠标拖动中部滚动区、滚轮、触控板和键盘。移动端使用原生手指滚动，不套外层手机框。

验收标准：

- PC 手机框尺寸为 390 x 844；
- 鼠标拖动能改变中部滚动区；
- 拖动不会误触链接；
- 移动 390/430 视口使用原生模式；
- PC 后台不加载移动壳层。

## 里程碑 6：重构 PC 四层运营架构

PC 后台页面标记为桌面页面，保持 1440px 布局，不套移动手机框。信息架构分为经营 Dashboard、微信 We分析、群脉 SCRM 运营、报告中心四层；规则与异常归 IT 管理。总部通过右侧总部 → 大区 → 城市 → 门店 Tab 切换组织范围，门店权限锁定。

验收标准：

- 10 个 PC 页面保持桌面布局，其中复聪大使历史页仅说明迁移报告已并入报告中心；
- PC 页面不引用 `prototype-shell.css/js`；
- We分析页面只还原原生能力与 Amplifon 事件码，不声称自建或读取真实平台数据；
- 报告仅支持按需生成/下载模板，不提供定期推送；
- 总入口能进入会员小程序与运营管理端；
- 页面分类清晰。

## 里程碑 7：完成业务状态、响应式几何与截图验证

建立一条可重复运行的验证链，覆盖库存、移动契约、我的页、点击链、Chrome runtime、响应式和业务 runtime。保存关键页面默认与 125% 字体截图。

验收标准：

- 总验证命令退出 0；
- broken local links 0；
- external URLs 0；
- viewport overflow 0；
- fixed overlap 0；
- 73 张正式 Figma Section 1 截图生成成功。

## 里程碑 8：生成公开交付说明和验证报告

形成客户可读 README、Gate A–G 验证报告、设计规格公开副本和实施计划公开副本。报告必须把已验证的静态原型能力与尚未生产联调的真实能力分开说明。

验收标准：

- README 提供四条演示路线；
- 验证报告列出 Gate A–G 命令、退出码、计数和截图证据；
- 后端与 IT 项逐项明确为“原型 mock 已覆盖，生产联调未执行”；
- Gate G GitHub Pages 与真机验收尚未执行，不提前标记 PASS。

## 里程碑 9：GitHub Pages 发布

GitHub Pages 发布尚未执行。后续发布只应复制正式整合原型、README、规格、计划、验证报告和截图，不包含客户源文件、凭据或 token。公开 URL 可访问并完成线上 smoke test，且 iOS/Android 真机证据齐备后，Gate G 才可标记为 PASS。

## 当前后端与 IT 联调项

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
