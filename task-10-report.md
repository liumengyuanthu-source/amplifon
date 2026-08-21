# Task 10 — responsive and visual acceptance

## Scope and evidence

- Formal acceptance baseline: 62 screenshots — 19 mobile pages at 390×844 in default and 125% type (38), ten priority routes at 375×812 and 430×932 (20), and HQ/store dashboards at 1440×900 in default and 125% (4).
- Required state evidence: 11 additional screenshots — home guest/member/invitee, R2 share modal, R3 invitee landing, R4 issued reward, commerce guest/member/low-balance, stores action, and store-detail action.
- Total: 73 `figma-*.png` files in `prototype/artifacts/screenshots/`.

## Automated gate

`validate-figma-responsive.mjs` is deliberately non-vacuous. It checks each mobile page at the scroll origin before any CTA is scrolled into view: exactly one `.app-scroll`, document/body width, visible key route selector, header/footer stability while the scroll region changes, a visible 44×44 return control, and a visible non-obscuring 400 control. It also asserts the 390×844 desktop stage, mobile native shell, 375 priority-route geometry, required UI states, and desktop KPI clipping/one-line stage at 125%.

| Group | Coverage | Result |
| --- | --- | --- |
| Mobile responsive | 19 × 390×844, 430×932, desktop 390×844 stage × default/125% | PASS |
| Mobile priority routes | home, service, code, benefits, me, stores, mall-confirm, R2, R3, R4 at 375×812/430×932 | PASS |
| PC desktop | all ten PC routes at 1440×900 in the existing responsive gate; HQ/store visual screenshots at default/125% | PASS |
| Required states | identity, referral, commerce, store action, HQ/store | PASS |

## Manual visual review

Every generated image was reviewed for header/back, origin content, clipping, imagery, primary action, 400 control, bottom navigation or action bar, safe area, state copy, and (where present) modal treatment.

| Pages / state | Review result |
| --- | --- |
| home — default, 375, 430, 125%, guest/member/invitee | PASS — identity fixture copy changes correctly; service CTA and tabbar remain clear of 400. |
| service, hearing-test | PASS — hero, list / primary test action remain readable at 125%. |
| code, benefits, me | PASS — member-gated copy and compact navigation remain legible; no member-code/FAB collision. |
| points, mall, mall-product, mall-confirm, mall-address | PASS — guest gates, member balance and low-balance fixture are distinct; confirm bar remains reachable. |
| products, product-detail | PASS — product cards, status, and service recommendation remain contained. |
| stores, store-detail, action feedback | PASS — city controls and store actions stay visible; feedback toast is presentation-only and does not hide the controls. |
| R1 | PASS — reward hero and poster CTA remain readable at 125%. |
| R2 — 375, 390, 430, 125%, share modal | PASS — poster QR/local invitation copy and share sheet remain contained; modal is visibly separate from background. |
| R3 — 375, 390, 430, 125%, invitee | PASS — invitee verification form and scope copy remain visible. |
| R4 — 375, 390, 430, 125%, issued reward | PASS — progress card and issued +500 state are readable; lower history is reached through the one scroll region. |
| HQ dashboard — default/125% | PASS — 1440 desktop stage, five KPI cards, drill-down, funnel, and evidence table are visible. |
| Store dashboard — default/125% | PASS — 1440 desktop stage, locked scope, five KPI cards, funnel, and evidence card are visible. |

## RED → GREEN records

1. The planned validator was absent: `node prototype/tests/validate-figma-responsive.mjs` exited 1 with `MODULE_NOT_FOUND` (RED). The new validator now exits 0.
2. Its first geometry run falsely treated scroll-clipped content as visible behind the footer 400 control. A focused geometry probe showed the 52×52 control at footer `y=702–754` while `.app-scroll` ended at `y=696`. The validator now clips candidates through scrolling ancestors rather than weakening the collision gate.
3. Screenshot audit found the first capture loop reused the final desktop-stage viewport for files named 390. The validator now reloads the declared viewport and asserts `innerWidth/innerHeight` before every capture; regenerated dimensions confirm 390×844, 430×932, and 1440×900 filenames.
4. Manual PC review found `PURCHASED` wrapping in HQ/store KPI tiles at 1440×900/125%. A one-line stage KPI assertion failed for both dashboards (RED). Shared `ops-delivery.css` now uses a smaller, non-arbitrary-break KPI value; the reward value is the concise `500 积分`, eliminating an otherwise clipped `DemoStore` suffix. The strengthened gate passes (GREEN).

## Exceptions / limits

- All business data remains local `DemoStore` evidence. CRM/SCRM, real reward ledger, phone, address, inventory, and map integrations remain outside Phase 1 and are labeled in the UI.
- At 125%, some below-fold content naturally begins outside the origin screenshot; it is neither clipped nor covered and remains reachable through the sole `.app-scroll` region.

## Fix Round 1 — R2 benefit strip

Review I-1/I-2 found that the third R2 benefit label crossed the poster’s light diagonal area. The original translucent white chip (`alpha=0.1`) left the text geometrically present but visually indistinct.

- RED: the strengthened R2-specific gate failed all four acceptance variants (375, 390, 430 default and 390/125). It verified three exact strings (`约 30 分钟`、`无需设备`、`专属邀请`), bounds, size, and overflow; each chip had alpha `0.1`, contrast `1.00`, and a CDP screenshot pixel probe inconsistent with an opaque chip surface.
- Fix: the existing strip location and poster composition are retained. The three chips now use a three-column grid with opaque `#8E0D24` surfaces, white text, gold outline, and compact two-line-safe layout under enlarged type.
- GREEN: every acceptance variant now asserts three exact chips, all content inside the poster, no strip/chip overflow, 12px+ type, one or two readable lines, opaque background, contrast >=4.5, and an internal screenshot pixel matching the chip background.
- Manual review: the regenerated 375, 390, 430, 390/125 images and R2 share-modal all show the complete third label above the QR area with stable contrast. At 125%, `约 30 分钟` uses two lines; all three labels remain complete and distinguishable.
