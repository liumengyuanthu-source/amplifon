# Task 12 Publication Report

## Publication result

- Authorized remote: `https://github.com/liumengyuanthu-source/amplifon.git`
- Branch source: `feat/figma-section1-20260821`
- First published implementation SHA: `6b3bae6745f857a0e4ddac4e89300cf7d60bffa5`
- Published at: `2026-08-22 06:42 CST (+0800)`
- Push mode: `git push origin HEAD:main`; fast-forward only, no force.

## Preflight evidence

- `git fetch origin main`: exit `0`.
- Before first push, `origin/main` was `279cee3`; current HEAD was `0 behind / 32 ahead`, and `origin/main` was an ancestor of HEAD.
- Fresh `node prototype/tests/run-all.mjs`: 17/17 validators `[exit 0]`; total exit `0`.
- Scope diff: 181 paths limited to prototype implementation, documentation, tests, local assets, evidence, plan/review ledger and task reports.
- Forbidden artifact extensions: PPT/PPTX, XLS/XLSX, MOV and ZIP count `0`.
- Publication safety, outbound scanner, combined absolute-path/secret scan and `git diff --check`: exit `0`. Two remaining URL-like scan hits were validator regex literals that prohibit temporary Figma URLs, not published outbound references.

## GitHub Pages evidence

The first bounded poll found the functional release marker `Figma Section 1 · Phase 1 可点击原型 v2026.08.21`. This evidence commit updates the public marker to `figma-section1-v2026.08.22` for the final post-push poll. All required endpoints returned HTTP `200`:

1. `https://liumengyuanthu-source.github.io/amplifon/`
2. `https://liumengyuanthu-source.github.io/amplifon/prototype/`
3. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html?identity=member`
4. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html?identity=guest`
5. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/home.html?identity=invitee`
6. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/r2.html?identity=member`
7. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/r3.html?invitee=1`
8. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/r4.html?identity=member`
9. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard.html`
10. `https://liumengyuanthu-source.github.io/amplifon/prototype/screens/dashboard_store.html`

## Online Chrome interaction smoke

PASS: guest/member/invitee privacy and salutation; fixed Header/Footer; real middle-content scroll; visible return; member QR and return; 400 dialog close/focus restore; stores → canonical detail and local-only store selection; three-question hearing result; guest product privacy and member detail; mall `1,260 → 60`; four local-only share channels; invitee `8826` binding without R4 disclosure; R4 BOUND → PURCHASED with one `+500` reward; HQ direct-child drilldown; store scope lock and shared `REF-DEMO-001` evidence.

No phone, map, WeChat, clipboard, download, payment, order, message or other external action was triggered. All mutable journey results remained in the prototype's local demo state.

## Gate G and production boundary

- GitHub Pages HTTP + online browser subgate: PASS.
- iOS physical device: `待真机验收`.
- Android physical device: `待真机验收`.
- Gate G overall: `PENDING`; not marked PASS because both physical-device records are unavailable.
- Production integration: `PENDING`; CRM/SCRM/YS/WeChat, real points/order/reward, organization authorization, security, SIT, UAT and Pilot remain interface- or client-evidence dependent.
