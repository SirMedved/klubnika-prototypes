---
title: Add a prototypes page for comparing nursery designs
type: feature
ticket: ''
created: '2026-12-28'
status: built
baseline_revision: 'f2d1e9acae9ff475070a8d68653fbce49fa929f7'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [README.md]
---

<frozen-after-approval reason="human-owned intent">

## Intent

The previous offline demo requires forwarding individual files and includes private instructions. Add ПРОТОТИПЫ to the shared navigation. Give visitors the same numbered logo, medal and announcement options to compare, combine and describe in a voice message. Keep motion examples and show the settled changes separately. Remove family greetings, photo requests and forwarding tools. Keep replies outside the site. Keep this change local.

Success means a phone user can open the page from the menu, compare four logos, four medals and five phrases and read back the chosen codes or describe a different direction.

</frozen-after-approval>

## Implementation Notes

This is a small static Astro page using existing artwork, videos, navigation, layout and catalog data. No changes to order handling or live branding.

The shared navigation in site/src/lib/site.ts links directly to the questions. The page in site/src/pages/prototypes.astro displays existing designs, examples and videos from site/public/prototypes. It keeps choices in the document and uses catalog data for photos and credits. Updated the navigation grid in site/src/styles/global.css and the flow and page count checks in site/tests.

## Plan Change Log

## Review Triage Log

Quick review found one medium and two low issues. All three were patched. No deferred findings.

1. Medium, patch. At 760 px the cart pointer overlapped the new menu row. Reproduced before the fix. In site/src/scripts/site.ts, point to the toast link when another row follows the cart. The regression test now passes.
2. Low, patch. A stale logo could pass the old count assertion. The flow now verifies both logo descriptions before and after the switch and checks the medal.
3. Low, patch. Counting videos missed media errors. The test now decodes each poster and checks that playback advances for each clip.

## Verification

Run npx astro check, npm run build and npx playwright test from site. Check navigation, selections, images and motion examples at desktop and phone widths. Verify the page contains no personal messages or photo requests.

Astro reported zero errors and warnings and built 128 pages. Playwright passed 89 tests. The five static checks ran on desktop only. Verified layouts from 320 to 1440 pixels and tested both clips at phone and desktop sizes. The standalone local preview also worked offline.
