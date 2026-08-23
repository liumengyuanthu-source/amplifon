# Task 8 Design QA — Legacy Referral and Appointment Entry

## Comparison target

- Source visual truth:
  - `docs/superpowers/specs/assets/referral-poster-legacy-target.png` — 300 × 612 px.
  - `docs/superpowers/specs/assets/referral-invitee-legacy-target.png` — 300 × 612 px.
  - `docs/superpowers/specs/assets/referral-progress-legacy-target.png` — 300 × 612 px.
  - `docs/superpowers/specs/assets/store-appointment-entry-target.png` — 1206 × 2622 px.
- Browser-rendered implementation evidence, deviceScaleFactor 1 / CSS pixels equal output pixels:
  - `prototype/artifacts/screenshots/referral-legacy-r2-390x844.png` — 390 × 844, member poster.
  - `prototype/artifacts/screenshots/referral-legacy-r2-390x844-font125.png` — 390 × 844, member poster, 125% text.
  - `prototype/artifacts/screenshots/referral-legacy-r2-430x932.png` — 430 × 932, member poster.
  - `prototype/artifacts/screenshots/referral-legacy-r3-390x844.png` — 390 × 844, invitee initial state.
  - `prototype/artifacts/screenshots/referral-legacy-r3-bound-390x844.png` — 390 × 844, invitee BOUND state.
  - `prototype/artifacts/screenshots/referral-legacy-r4-bound-390x844.png` — 390 × 844, member BOUND record.
  - `prototype/artifacts/screenshots/referral-appointment-entry-390x844.png` — 390 × 844, referral appointment entry.
  - `prototype/artifacts/screenshots/referral-appointment-entry-430x932.png` — 430 × 932, referral appointment entry.
- Density normalization: the three 300 × 612 legacy references and the 1206 × 2622 appointment reference were rendered beside the eight browser captures at a common visual height in `/private/tmp/task8-visual-compare.png`. Browser chrome was excluded. The implementation was judged at its named CSS viewport rather than stretching source pixels to imply false precision.

## Findings

No actionable P0, P1, or P2 mismatch remains.

- Fonts and typography: PingFang SC / Microsoft YaHei fallbacks preserve the reference's compact Chinese hierarchy. The 125% capture remains readable; automated inspection proves body copy ≥14px and compact labels ≥12px.
- Spacing and layout rhythm: R2 keeps the single centered poster and three-share-action hierarchy; R3 retains the hero, two benefit rows, verification/bound action, protection notice, and fixed tabs; R4 retains the dark summary, three-stage records, and fixed tabs. Both appointment widths preserve the fixed header, form rhythm, reachable confirmation CTA, and scroll tail.
- Colors and visual tokens: legacy pale rose, Amplifon red, WeChat green, dark progress summary, muted background records, and appointment magenta hierarchy align with the sources.
- Image quality and asset fidelity: the R2 QR is deliberately the verified, complete local QR asset rather than the non-scannable reference placeholder. Appointment uses an existing real hearing-service photograph, as required by the specification, with a stable full-width crop and no screenshot fragment or CSS-drawn substitute.
- Copy and content: inviter/invitee names, `AMP 8826`, benefit copy, BOUND / 待测听 state, `REF-DEMO-001`, selected 徐汇门店 context, and appointment boundary language are present. The R3 BOUND button and R4 live counts intentionally reflect the specified demo state rather than the static historical reference data.
- Controls and responsiveness: origin and scroll-end checks show document overflow 0, persistent-shell overlap 0, fixed regions stable, major controls ≥44 × 44, and no appointment tab bar at 390 × 844 or 430 × 932. The appointment 400 control is also visible inside the centered 390 × 844 desktop stage.

## Full-view comparison evidence

The combined sheet shows all eight captures against their exact corresponding references. Composition, section order, surface hierarchy, colors, typography, labels, QR presentation, fixed navigation, and appointment form structure were compared together rather than from memory.

## Focused-region evidence

Separate crops were not required because the source legacy screenshots are only 300 px wide and the equal-height combined rendering retained their complete UI structure. High-risk small details were verified independently by executable gates: the QR module matrix and presentation, exact selectors/copy, text floors, 44px controls, fixed shell geometry, scroll reachability, and appointment tab-bar absence.

## Comparison history

1. Initial automated pass found a missing R3 `data-invitee-landing` contract and stale responsive assertions for removed R2/R3 controls. The stable selector was added and both responsive matrices were updated to the legacy surfaces.
2. The first Figma-responsive pass exposed stale R2 benefit-strip/share assumptions, appointment desktop-stage 400 placement, and 125% `reward-status` clipping. R2 checks were rewritten around the current poster, share channels, and verified QR; the 400 control was anchored inside the centered stage; the KPI value alone was reduced from 22px to 21px without changing data or the five-column layout.
3. Post-fix combined visual evidence and fresh browser gates show no remaining P0/P1/P2 issue.

## Primary interactions and runtime evidence

- R2 member poster and share-channel surface rendered.
- R3 invitee verification advanced through AUTHORIZED to BOUND and revealed the store CTA.
- R4 member view exposed one canonical `data-referral-record` for `REF-DEMO-001` at BOUND.
- Appointment retained referral/store context, did not create an appointment, kept the confirmation control reachable, and rendered no tab bar.

## Follow-up polish

None required for Task 8 acceptance.

final result: passed
