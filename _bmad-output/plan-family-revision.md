---
title: Family review of header, motion and order guidance
type: feature
ticket: ''
created: '2026-12-30'
status: built
baseline_revision: 0e9d38497974e7a5ae6b238a749b82e017587c1c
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

The owner approved a combined revision, verification and Pages publication. Address feedback starting at 173. Keep the explicit demo motion override, pause, prior examples, navigation, contact channels and quantity rules. Confirm names before replacing blueberry photography.

## Work

- [x] Measure header at phone, tablet and desktop sizes. Double the phone fonts and enlarge labels. Move the medal onto the photo, remove its bottom word and striped seam.
- [x] Restore full-width falling fruit, rounder and 50% larger. Land tree fruit below the crown. Increase the ticker by 50%. Enlarge category buttons and animate a continuous rainbow rim.
- [x] Show Belarusian rubles only. Enlarge tiles. Preserve unavailable warnings, remove fruiting labels, align inputs, prevent rapid duplicate adds, preserve single steps.
- [x] Restore order guidance and a prototype. Reconcile open items with earlier evidence.

## Verification

Run the static checks, build and browser suite. Verify representative renders, motion and quantity edits. Review the diff, publish main, compare Pages to the accepted build and document gaps separately from acceptance.
</frozen-after-approval>

## Review Triage Log

1. Medium, patched. At 390 px the bright edges crossed the text. A gradient now caps opacity in the content column, including overlaps. The canvas test checks that bound.
2. Medium, patched. A sticky column was taller than a short window. It now scrolls with the page below 1080 px height. A 1280 × 768 check verifies the entire blueberry button can be reached.
3. False against the actual request. The owner asked for larger text in tiles and larger category buttons. Card width was not specified. The card grid continues to use the available width.
4. Low, patched. Landing boxes overlapped. Staggered fruit now settle in two rows below the same branches. The animation test checks all pairs for intersection and limits lateral travel.

## Verification notes

Observed a rapid double purchase with saved delivery. One isolated press of the quantity control did not reproduce a double increment. The guard applies only to identical purchases within 400 ms. A 4-step order guide and an interactive preview retain the previously separate walkthrough. The blueberry photo selection remains open, with all current photos numbered in the preview.

- [x] Astro check and build, 128 pages. Chromium desktop and mobile, 137 passed. Five duplicate mobile static checks skipped.
- [ ] Replace only the named blueberry photos once the requested varieties have been identified.

## Pages follow-up

The first remote run hit the 120-second limit on both 99-page strawberry walks. Retained the timeout and full checks, partitioned each walk into groups of at most 25 and checked summary uniqueness across each entire catalogue separately. The canvas now applies a CSS mask on resize. The test samples the rendered contrast over the full reading area. Local rerun passed 147 tests with five duplicate static checks skipped.
