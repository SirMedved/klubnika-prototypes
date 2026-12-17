---
title: Nursery storefront and order flow from the family review
type: feature
ticket: ''
created: '2026-12-17'
status: built
baseline_revision: '0bb7f66e7480c16bb53aa2bde082530ef0efdfeb'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

**Problem:** Customers cannot set a quantity in the price list or see how delivery affects the order until they reach the cart. The prototype still advertises the market and makes a draft look like a received order.

**Approach:** Apply the settled family requests in one local change. Success means a phone or desktop shopper can find a variety, explicitly add seven plants, change delivery and prepare an accurate, clearly unsent message.

## Boundaries & Constraints

**Always:** Keep Russian copy, the category column, search from two letters, filters, recommendations, bear, photo credits, current prices and existing cart items. Keep blueberry pricing by request.

**Never:** Publish, send messages, add CRM, invent addresses, schedules, claims, WhatsApp numbers, new minima or box rules. Defer colour experiments (8, 11), 3D lettering, reference tree and fullscreen fruit (12, 16, 20), missing media and lists (22–24, 28, 31), unverified agronomy and subjective photo replacements (42–44). Keep existing prototype limits provisional.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
|46|Independent rows|Set 7 and 3|Cart unchanged until explicit add of 7|Reject nonpositive and fractional counts|
|48|First add from any view|Dismiss picker|No mutation|Allow retry|
|48|Choose Minsk, pickup in Дзержинск or Белпочта|Confirm first add|Add once, remember across pages|Ignore stale market choice|
|48|Change method|Incomplete order|Keep lines, recompute all applicable deficits|Block draft until valid|
|49|Postal draft|Missing address|Explain missing fields|Preserve input|
|49|Copy denied|Valid draft|Select text and explain manual copy|Phone remains available|

</frozen-after-approval>

## Code Map

Paths below start in site/src. components/PalettePreview.astro overrides styles/global.css. components/Bear.astro uses percentage keyframes. components/CatalogControls.astro serves both crops. components/AddButton.astro already passes qtyFrom to scripts/site.ts. scripts/cart.ts owns km-cart-v2. pages/cart.astro repeats a minimum from lib/site.ts and scripts/order.ts repeats delivery labels.

## Tasks & Acceptance

**Execution:**
- [x] styles/global.css, components/{PalettePreview,Header,CategoryColumn,Bear}.astro: combine #4385BE, #F1DFC0 and alternating #EED16A buttons. Increase weight, type size and contact prominence. Enlarge box photo within 10–15%, centre and enlarge bear and fruit, preserve shake duration.
- [x] pages/{index,about,order}.astro, data/faq.ts, components/Footer.astro: remove seasonal market promotion, caption available photos, replace generic intro with growing boxes, annual peat replacement and custom packaging. Remove duplicate ordering and delivery sections from home.
- [x] components/{CatalogView,CatalogControls,SortCard,CategoryColumn}.astro, pages/catalog/, lib/sorts.ts, data/sorts.yaml: reuse cover or initial, enlarge photo links and names, centre view controls, highlight blueberry, retire Твист, keep other stock. Enable mobile photo enlargement. Show expandable details only with distinct verified content.
- [x] components/AddButton.astro, pages/catalog/[category]/[slug].astro, pages/cart.astro, scripts/site.ts: reuse editable quantities with minus/plus. Remove preset comparison. Extend the toast.
- [x] lib/site.ts, scripts/{cart,site,order}.ts, pages/cart.astro: share delivery definitions and validation between first add and checkout. Preserve the existing 75 BYN prototype threshold for Minsk and post pending confirmation. Keep pickup free of unconfirmed rules. Format structured text, instructions and phone fallback.
- [x] site/tests/{flows,preview,static,blueberry,bear}.spec.ts: replace obsolete expectations, cover matrix in Playwright and unit-test delivery boundaries with literal inputs.

**Acceptance Criteria:**
- 1–9: When browsing, buyers shall see readable controls and green add buttons.
- 10–19: When the header renders, ПИТОМНИК shall appear above the name and the bear shall repeat every ten seconds.
- 21–31: When visiting home, buyers shall see nursery practices and recommendations without market advertising.
- 32–44: When switching between table and Фото, filters shall persist. Overviews shall omit cultivar counts, novelty badges, КСД/НСД and redundant stock labels. Retired entries shall say Отказались от выращивания and prevent purchase.
- 45–47: When adding, the notice shall show variety, added count and cart link for longer than 3.5 seconds.
- 48–50: When generating the draft, buyers shall see unsent status, copy, Telegram, Viber and a prominent telephone alternative. Editing inputs shall invalidate stale text.

## Implementation Notes

The combined palette replaces the preview selector. Existing descriptions expand after the first sentence where additional text exists. All three review findings were reproduced and fixed. The delivery choice survives quantity changes on this page even if saving the choice fails.

Astro check passed. The build produced 127 pages. Playwright passed 39 tests and skipped 5 mobile repeats of desktop static checks. Checked layouts from 320 to 1440 px. No publication or messages.

## Plan Change Log

## Review Triage Log

Quick review: 3 medium, 0 high, 0 low, 0 false, 0 maybe-false.

| Verdict | Route | Evidence |
|---|---|---|
| medium | patch | After a simulated storage write error the add confirmation still reported success. |
| medium | patch | Two space presses raised 7 to 8. Typing 11 then clicking plus left 11 because the row was replaced. |
| medium | patch | The badge showed 22 with 11 available and 11 retired plants while the cart showed 11. |

## Design Notes

Use shared quantity markup with distinct input IDs. Keep the delivery choice separate from saved lines to avoid migrating baskets. Reuse the same constraints for warnings and submit. Keep unconfirmed values out of new requirements.

## Verification

From site run npm run check, npm run build and npm test. Inspect phone and desktop home, both catalogs, detail, picker, cart and draft for contrast, clipping and keyboard focus. Exercise cancel, reload, method switch and unavailable items. Do not send messages.
