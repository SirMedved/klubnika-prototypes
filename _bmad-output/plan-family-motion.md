---
title: Family preview with continuous motion and nursery examples
type: feature
ticket: ''
created: '2026-12-30'
status: built
baseline_revision: d76cc5b334170e486272795450e686b348351b54
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [AGENTS.md, README.md]
---
<frozen-after-approval>

## Intent

The owner approved all of the release plan (132–172) including publication. The demo currently loses every motion cue when OS motion is reduced. Deliver one verified family preview. Success means real visible cycles in both OS modes, correct shopping outcomes and four comparable root samples.

## Boundaries & Constraints

**Always:** Follow numbered checks 132–172 in the approved plan. Keep existing catalogue decisions and quantity rules.
**Never:** Send orders, add guessed blueberry RUB amounts, publish private references or substitute generated pictures in the live catalogue.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
|132|Demo|OS reduce on load and change|All motion plays|Manual pause works|
|158|Telephone|+375 or +7 with separators|Valid order shows both currencies|Other prefixes invalidate draft|
|161|Basket|15 available plants at 2.50/125|37.50 and 1875|Removed varieties excluded|
|170|Roots|Select a sample|Matched enlarged image|Close returns to examples|

</frozen-after-approval>

## Code Map

- site/src/layouts/Layout.astro supplies the price table. scripts/cart.ts reconciles stored orders, scripts/site.ts handles picker and canvas.
- site/src/components/Bear.astro owns the inline SVG and temporary pause. Header.astro renders the mobile and desktop brand. styles/global.css and styles/prototypes.css gate motion.
- site/src/pages/prototypes.astro owns the old poll. Keep gallery behaviour in index.astro.

## Tasks & Acceptance

- [x] site/tests: reproduce motion defect and update behavioural checks for the matrix and release plan.
- [x] site/src/components/Header.astro, Bear.astro, site/src/styles/global.css and site/src/scripts/site.ts: wire common motion, visible falls and header.
- [x] site/src/pages/cart.astro, index.astro and site/src/scripts/cart.ts: enforce country codes, reconcile both amounts, remove stand.
- [x] site/src/pages/prototypes.astro: replace old polling with selected designs and four isolated examples.
- [x] Run local suite and inspect rendered evidence. Record the authorised Pages verification separately in the release log.

When viewing any demo screen, visitors shall see the specified movement even with system reduction. When opening prototypes, visitors shall see only the current choices. When preparing an order, buyers shall see both listed currencies without a change of payment terms.

## Implementation Notes

The demo ignores OS reduction by default. PUBLIC_SITE_MODE=production restores the system preference. Preview assets stay on the prototypes page. Before publication the build produced 128 pages. 119 checks passed and five duplicate static checks were skipped by design.

## Plan Change Log

## Review Triage Log

Quick review. Six patches, no deferrals.

- 135–136, medium. Stagger fruit arrivals per side and test the gap to prevent overlap in the gutters.
- 145–146, low. Expand the logo viewport to include the final pen stroke.
- 156, medium. Allow panning on a narrow phone and compare rendered sizes in each photo dialog.
- 160, medium. Derive price pairs in the catalogue summary and FAQ from the same available varieties.
- 148 and 164, low. Include a large stationary face so phone users can read the lettering.
- 133–134 and 139, medium. Record actual shake timing, consecutive button presses, individual landing times and recovery after freezing Chromium in the separate release checks.

## Design Notes

Use one explicit demo setting independent of production builds. Retain the existing monetary data as the only price source.

## Verification

Run npm run check, npm run build and npx playwright test --workers=4 from site. Check both device layouts and full motion cycles locally and after release.
