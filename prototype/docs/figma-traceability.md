# Figma、HTML、状态、契约与测试追溯

视觉来源为 Figma section `2813:4527`，资产清单位于 `prototype/assets/figma-section1/source-map.json`。`首页-2` / node `2807:1892` 已记录为过期预约帧，排除原因是预约不在本期且不可同步。

| Screen ID / Figma node | HTML and evidence selector | Business state / contract topic | Test evidence |
|---|---|---|---|
| MP-HOME-01 / 2801:24 | `screens/home.html`; `[data-identity-summary]`, `[data-member-private]` | identity display, service/store routing | TC-01, TC-02, identity/runtime validators |
| MP-SERVICE-01 / 2807:2374 | `service.html`; service/hearing/store entries | existing retained service/hearing, no appointment | TC-05, TC-16, TC-17 |
| MP-MEMBER-CODE-01 / 2807:2957 | `code.html` | member code read/refresh required | TC-02, TC-22 |
| MP-BENEFITS-01 / 2813:3301 | `benefits.html`; `[data-member-private]` | member tier/points | TC-02, TC-22 |
| MP-MY-01 / 2815:4562 | `me.html`; `[data-display-salutation]`, `data-personal-module` | protected personal modules; no family collaboration | TC-01–TC-03, TC-30 |
| MP-POINTS-01 / 2827:762 | `points.html`; `[data-points-ledger]` | points ledger/reward relation | TC-04, TC-11–TC-15 |
| MP-HEARING-TEST-01 / 2827:96 | `hearing-test.html` | existing retained hearing flow | TC-05, TC-23 |
| MP-STORES-01 / 2827:1315 | `stores.html`; `[data-store-action]` | existing retained store/intent; no appointment | TC-16, TC-23 |
| MP-STORE-DETAIL-01 / 2827:2019 | `store-detail.html` | store detail / local fallback | TC-16, TC-23 |
| MP-MALL-01 / 2829:2993 | `mall.html`; `[data-commerce-access]` | member gate/catalog | TC-04, TC-12 |
| MP-MALL-PRODUCT-01 / 2829:2523 | `mall-product.html`; `[data-sku]` | SKU/stock retained domain | TC-04, TC-12, TC-24 |
| MP-MALL-CONFIRM-01 / 2831:3375 | `mall-confirm.html`; `[data-confirm]`, `[data-result]` | idempotent redemption | TC-12–TC-15, TC-24 |
| MP-MALL-ADDRESS-01 / 2831:3704 (overview) | `mall-address.html` | masked address | TC-04, TC-15, TC-24 |
| MP-PRODUCTS-01 / 2835:4070 | `products.html` | retained product list | TC-05, TC-23 |
| MP-PRODUCT-DETAIL-01 / 2835:4633 | `product-detail.html` | retained product detail/masking | TC-05, TC-15, TC-23 |
| MP-REFERRAL-01 / 2835:4904 | `r1.html`; `[data-referral-summary]` | referral ID/rules/invitation | TC-06–TC-11, TC-25 |
| MP-REFERRAL-02 / 2838:5624 (overview) | `r2.html`; `data-action="share"`, `[data-poster-name]` | local share events; display name boundary | TC-06, TC-07, TC-22/TC-25 |
| MP-REFERRAL-03 / 2844:86 (overview) | `r3.html`; `[data-referral-verify]`, `[data-referral-phone]` | eligibility/bind/consent | TC-03, TC-08, TC-09, TC-25 |
| MP-REFERRAL-04 / 2844:711 (overview) | `r4.html`; `[data-referral-progress]`, `[data-referral-advance]` | state progression/reward | TC-10, TC-11, TC-26 |
| PC-DASHBOARD-HQ / 2851:1961 (overview) | `dashboard.html`; `[data-org-children]`, `[data-dashboard-scope]` | direct-child hierarchy / HQ scope | TC-18, TC-20, TC-27 |
| PC-DASHBOARD-STORE / 2851:2695 (overview) | `dashboard_store.html`; `data-permission-scope="store"` | store lock | TC-19, TC-20, TC-27 |
| PC-STORE-01 / existing verified | `store-workbench.html` | binding review and audit integration | TC-28 |
| PC-EXCEPTION-01 / existing verified | `exceptions.html` | exception action and audit integration | TC-28 |
| PC-ANALYTICS-01 / existing verified | `analytics.html`; `[data-channels]`, `[data-events]` | `AmplifonDemoStore.shareEvents` / analytics ingest | TC-07, TC-20, TC-29 |
| PC-REWARDS-01 / existing verified | `rewards.html` | same points reward relation | TC-11, TC-26 |
| PC-MEMBERS-01 / existing verified | `members.html` | member/level view | TC-22 |
| PC-AMBASSADORS-01 / existing verified | `ambassadors.html` | migration data requires integration | TC-28 |
| PC-REPORTS-01 / existing verified | `reports.html` | on-demand reports only; no recurring push | TC-28, TC-30 |
| PC-RULES-01 / existing verified | `rules.html` | rule version evidence, no automatic decision | TC-25, TC-28 |

State implementation chain: HTML controls → `figma-state.js` / `referral-demo.js` / `ops-runtime.js` → `AmplifonDemoStore` → local events and DOM render. Integration replaces the local adapter only after the gates in `frontend-backend-contract.md`; the screen IDs and client operation topics remain stable.
