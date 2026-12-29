---
title: Deliver the audited spring nursery corrections and choices
type: feature
ticket: ''
created: '2026-12-29'
status: built
baseline_revision: '83175dba5979b3a6e4eb88fa744292a4f61c2399'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [README.md]
---

<frozen-after-approval reason="human-owned intent">

## Intent

The owner approved the December 29 audit action list for the next family handoff. Implement settled requests, put competing choices on ПРОТОТИПЫ and publish to GitHub Pages. Replace Каталог inside the main menu with КЛУБНИКА and ГОЛУБИКА. Remove duplicate crop links below it.

Success means a family member can follow the published link on a phone, see the corrections, compare the open choices and answer by code or describe a direction. The owner gets a verifiable change list and a short update for forwarding after each handoff.

## Boundaries & Constraints

**Always:** Preserve the agreed order rules, basket, phone help, category routes, photo credits, retired and recommended lists, and the bear. Track each requested outcome separately from acceptance. Use supported facts. Respect pause and reduced motion.

**Never:** Change the archived prototype, invent claims or customer contact channels, submit a real order, send messages to relatives, publish private discussion files, or mark decisions accepted by inference.

## I/O & Edge-Case Matrix

| ID | Scenario | Input | Expected | Edge |
|---|---|---|---|---|
|88|Menu|Any page|One link per crop inside navigation, correct current state|No duplicate row or overflow|
|89,91–96|Motion|390, 1280, 1440 widths|Visible moving berries outside reading areas and animated outlines on all six categories|Reduced motion and pause stop them|
|3–9,39,57,83,95,102|Readability|Phone and desktop|Original yellow, bright distinct blueberry, real bold heading and contact weights, clear postal terms and exact 2027 announcement|No cut text or obscured inputs|
|42–44,66–76,90,103|Cultivars|Table, tiles and detail|Inspect all gallery frames, distinct sourced detail, consistent Flair, readable root ball|No guessed identities or unsupported agronomy|
|8,11,12,20,86–87,97–101|Choices|Select combined variants|Live named alternatives with stable identifiers and revised berry lettering, coin motion and other outstanding choices|No implied approval|
|111–129|Handoff|Published revision|Update linked per-request evidence and draft family status|Disclose unverifiable items|

</frozen-after-approval>

## Code Map

- site/src/lib/site.ts, components/Header.astro and Footer.astro share navigation. scripts/site.ts draws a canvas and currently disables it on phones. styles/global.css assigns both weights to one file and animation to the wrong links.
- site/src/pages/order.astro, index.astro and cart.astro present order details. The current gallery has six items but seven columns.
- site/src/data/sort-details, blueberries.json, lib/sorts.ts and pages/catalog hold facts and image lists. pages/prototypes.astro owns design comparisons.
- site/tests/family-order.spec.ts locks in the mobile regression. flows, showcase and blueberry tests cover related behavior. README.md documents the project.

## Tasks & Acceptance

- [x] Correct shared navigation, typography, announcement, delivery emphasis, gallery and background. Test the actual visual targets and keep controls reachable.
- [x] Update catalog data and views, preserve provenance and validate aliases. Check thumbnail and enlarged photos.
- [x] Refresh prototypes and check that all updated choices are accessible by phone, including motion alternatives and previously local experiments.
- [x] Record the repeatable handoff steps and individual results, protecting private evidence outside the deployment. Validate locally, then verify the published revision and prepare the parent message.

When either crop is chosen the site shall open its own catalog. When a visitor scrolls a narrow page the reading area shall remain unobstructed while berries are visible. When a design is undecided the site shall offer the comparison separately.

## Implementation Notes

Implementation covered the shared shell, catalog and gallery corrections, prototype choices, crop-specific facts and handoff records. The private evidence and forwarding draft stay outside the repository.

## Plan Change Log

## Review Triage Log

1. Medium, patch. Old 6Б and 8Б were already assigned to phone and copy decisions. Use free numbers for new groups.
2. Medium, patch. Only swatches changed for the sidebar, footer and hints. Apply choices to matching elements on the prototype page.
3. Low, patch. The green lettering sample retained a blue second word. Add a separate all-green switch on the sand background.
4. Medium, patch. The long fall crossed text in the header preview. Isolate that experiment on an empty full-height surface.
5. Medium, patch. A bear click could override global pause and reduced motion. Give both precedence and test both.
6. Medium, patch. NIAB credited both Malling frames. Verify the source page, caption and photo destinations including secondary frames.
7. Low, patch. Bluegold repeated berry size and height. Keep each fact once.

## Design Notes

Use the existing Astro shell and the existing prototypes page. Keep references to the local audit out of public HTML.

## Verification

Run npx astro check, npm run build and npx playwright test from site. Inspect mobile and desktop renders. After the approved push check GitHub Pages, navigation, visible animation, choices and content.

Local verification after all seven review fixes: Astro check clean, production build successful, 109 Playwright tests passed with five duplicate static checks skipped. Inspected phone and desktop layouts and checked visible moving pixels on both edges across six routes at three widths. Post-deployment evidence and decisions are tracked separately in the private handoff register.
