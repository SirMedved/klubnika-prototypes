---
title: Apply nursery caption and preview the selected header
type: feature
ticket: ''
created: '2026-12-30'
status: built
baseline_revision: d01b6049463a95c7270704b85e1a40702a4a1f75
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [AGENTS.md, README.md]
---
<frozen-after-approval>

## Intent

The owner approved both corrections for GitHub Pages. Visitors should see the corrected growing method on the About page and the selected header combination on mobile and desktop.

- 247. The strawberry photo on the About page shall read «Процесс выращивания клубники осуществляется в специально разработанных и изготовленных нами контейнерах». This supersedes the earlier wording about boxes.
- 248. The photo description shall no longer identify the container as a cassette. Preserve the actual photograph.
- 249. The header shall retain the original 26А wordmark and its red handwritten city name.
- 250. Both header telephone numbers shall use the exact green from 27Б. Keep the existing size, names, navy labels, links, order and all other contact surfaces.
- 251. Visitors shall still be able to compare 26А and 26Б, red 27А and green 27Б. Identify the combination being tried in the header without claiming final acceptance.

</frozen-after-approval>

## Implementation Notes

This is a presentation change using two existing colours and one caption. Preserve ordering, animation and gallery behaviour.

The old header colour also supplied the red phone sample. global.css now shares the existing 27Б green with prototypes.css while 27А keeps its original red. Header layout and telephone data were unchanged. The prototypes page identifies the current pair and links to the homepage. The About caption uses the exact supplied wording and a short alt description identifies the fruit and containers.

The two regression tests in nursery.spec.ts failed with the earlier red links and cassette wording on both mobile and desktop. Confirmed the selected colour, preserved phone sizes and complete caption at 320, 390, 768, 1024, 1280 and 1440 pixels.

## Plan Change Log

## Review Triage Log

Quick review. Three findings. One medium and one low patched. One false. No deferrals.

1. False, 247. The earlier suggestion about special boxes referred to the same photograph, superseded by the supplied caption. The separate paragraph about the plantation accompanied a different image and was not identified for replacement.
2. Medium, 250. Green with the previous beige stroke had 2.47:1 contrast. Retain the specified green and use the existing paper colour for the same 5px stroke, giving 3.14:1 against the stroke. Visually checked both widths and covered the stroke in the phone test.
3. Low, 251. Private handoff checks already verify the code pair and homepage link. Extended the committed prototype test so CI covers that copy and link too.

## Verification

Run npm run check, npm run build and npx playwright test --workers=4 from site. Inspect the caption, both phone links and the samples at phone, tablet and desktop widths. Check demo motion before and after a preference change. Verify the published site against the approved build.

Final local checks after review. Astro reported zero diagnostics. The build produced 128 pages. Chromium passed 169 tests, with five duplicate static checks skipped on mobile.
