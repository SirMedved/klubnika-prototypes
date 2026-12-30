---
title: Nursery gallery, header and request guidance
type: feature
ticket: ''
created: '2026-12-30'
status: built
baseline_revision: 4ba24850557dcf1c3f303f2ea6f89968e0ed445b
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

The owner selected one Pages release for the presentation and request text. Success means a mobile or desktop visitor sees the former fair cover with legible labels on three photos, understands how to send a request and can still use every original control.

- 232–234. Under the logo show «РАССАДА КЛУБНИКИ В БЕЛАРУСИ» on one line across its width in the dark blue of the navigation.
- 235–236. Slightly enlarge the leaves in the current 22Г seedling layout at small and large sizes. Retain the fruit and root ball. Preserve the original prototype for comparison.
- 237–238. Share the animated category border with every main menu button. Keep existing press effects, colours, active state, basket badge and manual pause. Demo animations start with either system motion preference.
- 239–243. Restore the large fair cover in the homepage gallery. Put «Дожинки 2026», «Часть нашей плантации» and «Отправка по почте» directly on the matching photos. The postal label belongs to the post office, not the packing photo. Keep all existing photos, zoom, video and header fruit.
- 244. Restore both paragraphs from the former site next to footer contacts, including the display-only prices, internet shop wording and domain. Retain confirmation of availability and price. No additional legal conclusions.
- 245–246. Explain why the form asks for contacts and postal details. State that the visitor prepares a draft locally and sends it manually. Preserve every channel, quantity rule and data flow. No real messages.

</frozen-after-approval>

## Implementation Notes

Small presentation and copy changes reuse the existing gallery, motion, original illustrations and form. No changes to order processing or external services.

Header.astro and global.css size the new line against the logo container. Navigation shares the category border and pause rule. RootPlant.astro layers the unchanged 22Г illustration at the crown in RootButton and Roots, scaling only the foliage by 7.5%. The first visual check caught a gap near the right leaf. The corrected boundary follows the gap above the fruit stem.

The homepage gallery restores the former first image. Labels stay over the photos including zoom. The prototypes page links directly to the seedling comparison. Footer.astro uses the two original paragraphs with punctuation and hyphenation corrections. The cart explains the local draft without changing submission logic.

The first run also caught an unintended change to the expected caption on the delivery page. Restored that test. The requested short label is for the homepage.

## Plan Change Log

## Review Triage Log

Quick review. Five findings, all patched. No deferrals.

1. Medium, 243. At 1440 × 400 the 260px label extended beyond a 222px postal photo. Limit width and scale type by viewport height. Check both edges before and after zoom.
2. Low, 241–243. The caption background used a new shade. Replaced it with the approved navy variable per README.
3. Low, 244. Prior test no longer checked the prices sentence. Assert both complete footer paragraphs.
4. Low, 245–246. The form test omitted the field purposes and local preparation. Check both explanations are visible before preparing the draft.
5. Low, 236. The comparison had a direct URL but no local link in the change summary. Link to the section from the prototypes introduction.

## Verification

- From site run npm run check, npm run build and npx playwright test --workers=4.
- Inspect gallery labels, zoom, root proportions, navigation and form across 320–1440 pixels. Recheck manual pause and live motion changes. Verify public Pages against the build after the approved deployment.

Final local build. Astro checked 58 files with no diagnostics and built 128 pages. Chromium passed 165 tests. Five duplicate checks of static files skip the mobile project by design. Confirmed the short-window postal label at 1440 × 400 and all three overlay labels at six widths. Contact form tests used synthetic data without sending messages.
