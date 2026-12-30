---
title: Apply nursery selections 206–219
type: feature
ticket: ''
created: '2026-12-30'
status: built
baseline_revision: 62c053d6f353c98511b88b0b87f66cdb92ebc415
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

The owner approved items 206–219 and publication on Pages. Apply the selections in the real catalogue. Show 22Г with the berry at both sizes, preserve the Murano gallery photo and remove the address under the logo only. Restore saturated falling berries behind content while preserving demo motion and controls. Use green for the spring ticker, the five-plant minimum after both prices and a larger, single-line recommendations title spanning two cards where available. Replace only Duke, Legacy and Bluecrop with vivid cultivar-specific photos of ripe berries and credit sources. Keep the remaining twelve unchanged.

Success means the deployed pages show the same choices at phone, tablet and desktop widths with working zoom, prices and ordering. The prototypes should reflect the current choices and retain the comparisons.

</frozen-after-approval>

## Implementation Notes

Small display and asset changes reuse the existing controls, data and layout. No change to ordering eligibility or stored state.

- Header and catalogue share the existing logo, prices and minimum quantity. Header and footer are tested independently.
- RootButton and Roots share the 22Г asset in site.ts. The prototype comparison retains the separate nursery photograph. The gallery keeps its original Murano slide.
- The canvas now renders the same colours across its width. Bright berries interfered with red phone numbers in mobile captures. Solid backing behind text protects the numbers, labels and catalogue copy.
- Recommendations use their first two grid tracks and scale with the available space. The single-column layout uses the full track.
- Replaced the three blueberry files and their photo credits only. Source pages identify each cultivar. Photo licensing remains unverified.

## Plan Change Log

## Review Triage Log

- Medium, patched. Under 209 the moving background crossed labels on the prototype photo sheet. Captures reproduced this at 390 and 1440 px. The links now have an opaque backing and a regression assertion.
- Medium, patched. Under 205–207 replacing the shared root image also removed the original comparison from the prototype page. The Murano slide uses a different asset. Added a dedicated comparison button with zoom and a test for the original URL.

## Verification

- Astro check returned no diagnostics and the build produced 128 pages.
- Playwright passed 151 tests. The project skips five duplicate static checks on mobile.
- Browser checks at 320, 390, 768, 1024, 1280 and 1440 px covered zoom, source attribution, the recommendations grid and cart. Motion checks ran with both system preferences and after switching preferences.
- Compared SHA-256 digests of the full set of blueberry covers against the previous release. Only the three requested files changed.
