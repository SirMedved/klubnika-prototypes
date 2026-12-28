---
title: Local spring preorder walkthrough for the nursery
type: feature
ticket: ''
created: '2026-12-28'
status: built
baseline_revision: '8bb693f7867182928d13c6c2f1c447187e745d04'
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

The nursery accepts orders by plant count. The current storefront rejects valid orders by price and allows partial postal boxes. A customer should be able to select available plants and prepare a valid spring request on a phone. Prove this by changing the same basket between collection and postal delivery, correcting quantities and checking the unsent draft.

## Boundaries & Constraints

**Always:** The latest family replies supersede the earlier provisional terms. Keep current prices for strawberries, credits, contacts, saved baskets, routes, keyboard controls and manual sending. Keep all work local. Use the family's own roots photo. Avoid unconfirmed dates, awards and stock promises.

**Never:** Send, publish, push, change the archived site, add blueberries to strawberry checkout, silently increase saved orders or commit a proposed logo or medal before selection.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
|1|Minsk or pickup|14 then 15 plants|Accept 15 regardless of cost|At 14 show one missing|
|2|Per variety|4+11 then 6+9|Accept 6+9|Name the short variety at 4|
|3|Post|29, 30, 35, 60, 90|Only full boxes of 30|Explain the gap to a full box|
|4|Payment|30 then 60 by post|Cash on delivery then phone agreement|No invented payment method|
|5|Saved basket|Unavailable or underfilled line|Show correction and keep removal|Block invalid draft|

</frozen-after-approval>

## Code Map

- site/src/lib/delivery.ts owns the current price threshold. site/src/lib/site.ts exports it. Consumers include site/src/scripts/cart.ts, site/src/scripts/site.ts, site/src/components/DeliveryOptions.astro and site/src/pages/cart.astro.
- site/src/scripts/order.ts formats the draft. site/src/data/faq.ts and site/src/pages/order.astro repeat terms.
- site/src/components/Header.astro and site/src/styles/global.css control both widths. site/src/components/CatalogView.astro and SortCard.astro render the same varieties.
- site/src/data/sorts.yaml labels Aprica seasonal. site/src/data/blueberries.json stores separate blueberry prices. site/src/data/sort-details/sandra.json matches the quoted sentence.

## Tasks & Acceptance

**Execution:**
- [x] site/tests/preview.spec.ts and family-order.spec.ts cover all five rows. Update obsolete expectations in flows.spec.ts, blueberry.spec.ts and showcase.spec.ts.
- [x] Replace the monetary check with shared count rules in the listed consumers. Update Quantity.astro and add controls to start at five, step by one, and validate the final quantity. Remove Monday. Keep messages and draft consistent.
- [x] In cart.astro explain missing fields, copying, opening a messenger and sending the request. Offer Rita's phone. Update order.astro and faq.ts.
- [x] Update header and styles for larger contact details, staggered presses, a moving border, separate crop links and a pausable year-free preorder line. Respect reduced motion.
- [x] Show the actual root ball beside strawberry names. Update site/src/pages/index.astro with the packing and Murano photos and short factual copy. Set Aprica available and blueberries to 13 BYN. Expand Sandra using its existing facts. Check credited replacements for Elli, Malling Centenary, Kimberley, Henry, Vivara and Valter under site/src/assets/sorts. Keep uncertain identities for family review.
- [x] Keep disputed design combinations and Telegram media in the separate local review folder.

**Acceptance Criteria:**
- When a user changes quantities or delivery, the page shall update the guidance and invalidate a stale draft.
- When a shopper copies a request the site shall say that sending is still required.
- When a visitor opens blueberries, each price shall be 13 rubles without strawberry ordering controls.
- When the catalog opens at phone width, names, photos, quantities and contact buttons shall remain usable.

## Implementation Notes

The storefront uses the first undated spring announcement for local testing. The family can compare alternative announcements, lettering and medals offline in ../klubnika-prototype-review/telegram-spring/index.html. The Telegram files stay outside the deployment tree. Photo credits are recorded. The family still needs to check Valter, and reuse rights for the new third-party photos remain unverified.

Astro reported zero errors, warnings or hints and built 127 pages. Playwright passed 85 cases. The five static checks ran once on desktop and were skipped on mobile. Checked phone and desktop layouts and tested the offline demo at 320, 390 and 1280 pixels, including downloads and PNG export. Verified the Telegram archive and decoded both videos.

## Plan Change Log

## Review Triage Log

Quick review identified seven issues. All seven were patched locally.

1. Cart edits. An empty Alba quantity reverted to ten after increasing Murano. Preserve invalid edits by variety until corrected. The regression test failed before the patch and now passes.
2. Delivery picker. Four Alba and eleven Murano met the overall minimum but hid the warning for Alba. Show the per-variety warning separately. The regression test failed before the patch and now passes.
3. Navigation. Scope the current strawberry link to its catalog pages. Keep the home accent decorative.
4. Motion. Apply the visitor's reduced motion preference and pause control to both the bear and canvas. Added a browser check.
5. Blueberries. Replace the price enquiry with phone ordering on priced detail pages. Added a browser check.
6. Valter. Preserve attribution for the previous photo in archivedPhotos.
7. Order contacts. Match the red in the family's selected 6Б sample (#db1016).

## Design Notes

Use one validator for live hints and final submission. Calculate eligibility from available plants and full boxes. Keep totals for display. Mask the root photo at layout time to preserve the original.

## Verification

Run in site. Run npx astro check, npm run build and npx playwright test. Inspect rendered phone and desktop cases, keyboard focus, motion controls, local downloads, and the five basket cases above.
