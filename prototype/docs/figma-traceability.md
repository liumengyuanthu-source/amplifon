# Figma、HTML、状态、契约与测试追溯

Figma section is `2813:4527`; selected asset provenance is in `prototype/assets/figma-section1/source-map.json`. R2, R3, R4 and appointment are **USER_REFERENCE**, sourced from the user-provided legacy screenshots rather than Figma; they must never be described as Figma nodes. A selector marked `HTML` must exist in the named screen. A selector marked `RUNTIME` is generated/read by the named shared file; that file owns the selector after render.

| Screen ID | Selector / provenance | Figma evidence | Business state / client operation | Test evidence |
|---|---|---|---|---|
| MP-HOME-01 | HTML `screens/home.html` `[data-identity-summary]` | node `2801:24` | identity display and service/store routes | TC-01/TC-02 |
| MP-SERVICE-01 | HTML `screens/service.html` `[data-hearing-entry]` | node `2807:2374` | retained service/hearing; no appointment | TC-05/TC-16/TC-17 |
| MP-MEMBER-CODE-01 | HTML `screens/code.html` `[data-member-qr]` | node `2807:2957` | member code read/refresh | TC-02/TC-22 |
| MP-BENEFITS-01 | HTML `screens/benefits.html` `[data-member-private="benefits"]` | node `2813:3301` | member tier/points | TC-02/TC-22 |
| MP-MY-01 | HTML `screens/me.html` `[data-display-salutation]` | node `2815:4562` | protected personal modules; no family | TC-01/TC-02/TC-30 |
| MP-POINTS-01 | HTML `screens/points.html` `[data-points-ledger]` | node `2827:762` | ledger/reward relation | TC-04/TC-11/TC-15 |
| MP-HEARING-TEST-01 | HTML `screens/hearing-test.html` `[data-hearing-start]` | node `2827:96` | retained hearing flow | TC-05/TC-23 |
| MP-STORES-01 | HTML `screens/stores.html` `[data-store-action="select"]` | node `2827:1315` | retained normal store flow; referral context routes to appointment entry only | TC-16/TC-23/TC-31/TC-34 |
| MP-STORE-DETAIL-01 | HTML `screens/store-detail.html` `[data-store-action="select"]` | node `2827:2019` | retained store detail | TC-16/TC-23 |
| MP-MALL-01 | HTML `screens/mall.html` `[data-sku="SKU-DRYBOX-001"]` | node `2829:2993` | catalog/member gate | TC-04/TC-12 |
| MP-MALL-PRODUCT-01 | HTML `screens/mall-product.html` `[data-sku]` | node `2829:2523` | SKU/stock retained domain | TC-04/TC-12/TC-24 |
| MP-MALL-CONFIRM-01 | HTML `screens/mall-confirm.html` `[data-confirm]` | node `2831:3375` | idempotent redemption | TC-12/TC-14/TC-24 |
| MP-MALL-ADDRESS-01 | HTML `screens/mall-address.html` `[data-save-address]` | section overview `2831:3704` | masked address | TC-04/TC-15/TC-24 |
| MP-PRODUCTS-01 | HTML `screens/products.html` `[data-product-card]` | node `2835:4070` | retained product list | TC-05/TC-23 |
| MP-PRODUCT-DETAIL-01 | HTML `screens/product-detail.html` `[data-product-id="PRODUCT-DEMO-001"]` | node `2835:4633` | retained product detail/masking | TC-05/TC-15/TC-23 |
| MP-REFERRAL-01 | HTML `screens/r1.html` `[data-nav="r2.html"]` | node `2835:4904` | referral invitation/rules | TC-06/TC-07/TC-25 |
| MP-REFERRAL-02 | HTML `screens/r2.html` `[data-referral-poster]` | USER_REFERENCE; user-provided `referral-poster-legacy-target.png`; not Figma | local legacy poster/share display | TC-06/TC-07/TC-22 |
| MP-REFERRAL-03 | HTML `screens/r3.html` `[data-referral-verify]` | USER_REFERENCE; user-provided `referral-invitee-legacy-target.png`; not Figma | eligibility/bind then referral store entry | TC-03/TC-08/TC-09/TC-25/TC-31 |
| MP-REFERRAL-04 | RUNTIME `shared/referral-demo.js` `[data-referral-progress]` | USER_REFERENCE; user-provided `referral-progress-legacy-target.png`; not Figma | BOUND progress display; no advance/reward write | TC-10/TC-11/TC-26 |
| MP-APPOINTMENT-ENTRY-01 | HTML `screens/appointment.html` `[data-appointment-entry]` | USER_REFERENCE; user-provided `store-appointment-entry-target.png`; not Figma | referral page arrival and display-only existing-flow fields; no appointment write | TC-31/TC-32/TC-33/TC-34 |
| PC-DASHBOARD-HQ | HTML `screens/dashboard.html` `[data-dashboard-scope-tab]` | section overview `2851:1961` | right-side HQ/REGION/CITY/STORE scope tabs | TC-18/TC-20/TC-27 |
| PC-DASHBOARD-STORE | HTML `screens/dashboard_store.html` `[data-permission-scope="store"]` | section overview `2851:2695` | locked store scope | TC-19/TC-20/TC-27 |
| PC-STORE-01 | HTML `screens/store-workbench.html` `[data-screen-id="PC-STORE-01"]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | binding review/audit | TC-28 |
| PC-EXCEPTION-01 | HTML `screens/exceptions.html` `[data-screen-id="PC-EXCEPTION-01"]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | exception action/audit | TC-28 |
| PC-ANALYTICS-01 | HTML `screens/analytics.html` `[data-channels]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | DemoStore share events/analytics | TC-07/TC-20/TC-29 |
| PC-REWARDS-01 | HTML `screens/rewards.html` `[data-reward-records]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | shared reward relation | TC-11/TC-26 |
| PC-MEMBERS-01 | HTML `screens/members.html` `[data-module="members"]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | member/level view | TC-22 |
| PC-AMBASSADORS-01 | HTML `screens/ambassadors.html` `[data-module="ambassadors"]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | migration integration | TC-28 |
| PC-REPORTS-01 | HTML `screens/reports.html` `[data-module="reports"]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | on-demand report only | TC-28/TC-30 |
| PC-RULES-01 | HTML `screens/rules.html` `[data-module="rules"]` | APPROVED_SOURCE_MAP_EXCLUSION; reason: no supplied Section node; owner: Amplifon UX/Figma Owner; evidence: source-map approvedExclusions | rule evidence/no automatic decision | TC-25/TC-28 |

State chain: HTML controls → `figma-state.js` / `referral-demo.js` / `ops-runtime.js` → `AmplifonDemoStore` → local event and DOM render. Integration replaces only the adapter after `frontend-backend-contract.md` gates close; screen IDs and selector ownership remain stable.
