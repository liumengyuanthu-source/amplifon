# Amplifon Phase 1 Design QA

QA date: 2026-08-18  
Design source: `安湃声小程序_UI设计原型_HTML全套.zip`  
Implementation: `app/`  
Target viewports: mobile 390×844; PC 1440×900

## Comparison scope

- Mobile source vs implementation: home, service, benefits, member code, referral 1–4, points, me.
- PC source vs implementation: HQ dashboard and store dashboard; newly created store workbench and exception center inherit the ZIP dashboard shell, palette, typography, KPI cards, panels and table treatment.
- Fourteen final screenshots are stored in `implementation-captures/`; twelve original ZIP captures are stored in `source-captures/`.

## Mandatory passes

### Typography and copy

The implementation keeps the ZIP font stack, weights, scale, line heights and Chinese hierarchy. No source page copy was substituted merely for style. Production-unknown values remain documented as illustrative in the delivery hub and contracts; the default screen visual is not covered by an extra badge, preserving the source composition. The delivery hub headline was widened after QA to avoid an isolated “可” at the end of a line.

### Spacing, layout and surfaces

Mobile DOM and page CSS are adopted directly from the ZIP, preserving 390×844 frames, 20 px gutters, card radii, shadows, banner proportions and 84 px bottom navigation. PC pages retain the 220 px dark navigation, white analytical cards, KPI strip, funnel, report panels and restrained red palette. The HQ hierarchy strip is an explicit Adapt required by the confirmed business criteria; it does not replace the source KPI/funnel modules.

### Viewport resilience

The 10 ZIP-derived core mobile pages report `innerWidth=390`, `scrollWidth=390`, `innerHeight=844`. The four ZIP-derived core PC pages report `innerWidth=1440`, `scrollWidth=1440`, `innerHeight=900`. No horizontal overflow was observed. The expanded 29-screen/视图 delivery hub includes recording-derived existing-capability pages, hearing test, personal-center utilities, product/store details, points redemption and the complete PC module set. The latest browser Gate passes 390 mobile geometry and 1440 desktop geometry.

### Color and tokens

Source colors are preserved: Amplifon red, pale rose background, near-black text, gold membership accents, green success and amber warning. New overlays and PC actions reuse the same token family; no unrelated gradient or generic blue component library was introduced.

### Image and icon fidelity

The ZIP assets `persona1.png` and `qr.png` are copied locally and remain unchanged. Inline SVG icons are retained from the source pages rather than redrawn. No external image URL, generated placeholder avatar or CSS-art replacement was introduced.

### States and interactions

Five-entry navigation and all primary actionable surfaces are keyboard/click wired. Default, loading, empty, error, permission-denied, expired, duplicate-binding and success states are available. The current appointment entry is retained without creating a new appointment flow; “我的产品”, “寻找门店” and the existing points-mall journey are reachable; family collaboration is absent. HQ drilldown was browser-clicked through REGION→AREA→CITY→STORE; STORE is a leaf and the store view is locked. Reports are on-demand only.

### Accessibility

Runtime-added actions receive role, keyboard activation and focus-visible treatment. Mobile tabs are at least 44 px high; smaller source CTA labels are promoted to their containing card/banner as the clickable target. Dialogs use `role=dialog`, `aria-modal`, focus placement and close actions. Reduced-motion CSS disables overlay transitions/spinner animation. Source icon semantics and available alt text remain intact; final WCAG audit with production content is still a pre-release activity.

## Findings resolved during QA

1. Important / visual compositor: a transformed, blurred fixed “illustrative data” badge caused captured layers to shift or clip on some source pages. Fix: default source screens no longer inject the badge; qualification remains in the delivery hub/contracts, and the badge is available only with `?evidence=1`.
2. Important / tap target: source text-level actions such as “生成邀请海报” and “立即预约” initially had 35–38 px clickable rectangles. Fix: interaction is attached to the containing banner/care card; bottom tabs are 44 px high.
3. Minor / typography: the delivery hub headline produced an awkward single-character wrap. Fix: increased headline measure and slightly reduced the maximum display size.
4. Required scope Adapt: the ZIP PC source exposed recurring/Phase 2 report push. Fix: removed the action and scheduled row on all four Phase 1 PC pages; retained only on-demand generation/export.

## Remaining external dependencies

CRM/SCRM/YS/organization/points/report production data, WeChat authorization/share, security, audit, SIT/UAT and pilot evidence are not visual QA passes and remain `PENDING_INTEGRATION`.

final result: passed
