---
title: Nursery contacts, pickup and visual comparisons
type: feature
ticket: ''
created: '2026-12-30'
status: built
baseline_revision: cf6a806d8b13624a5e0b24bd9d5362bb4e187d03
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

The owner selected one Pages release for the new feedback. Restore bright whole berries behind captions, correct pickup directions, enable the nursery's existing WhatsApp contact, and help visitors understand how to send a request. Compare unresolved motion and colour choices in prototypes. Success means these behaviours are visible on the public pages at phone, tablet and desktop widths with working checkout and motion.

## Boundaries & Constraints

**Always** keep the current store colours and meadow landing until a comparison is selected. Preserve pause, disabled system preference override for this demo, all existing samples and the 22Г seedling. Keep BYN, current quantity rules, recipient fields and manual copying.

**Never** send messages, prefill personal data in a URL, publish legal classifications, invent a privacy policy or make a checkbox mandatory. Do not deploy to the production domain.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| 220 | Caption | Berry passes behind «Наши сорта» | No straight cut through a berry at an invisible rectangle. Letters remain readable. | Keep photos and controls above the field. |
| 221 | Tree | Compare fall endpoints | Show ordinary landing and continued downward motion to the visible bottom in prototypes. | Pausing stops motion. |
| 222 | Contacts | Open WhatsApp | Open the existing chat with Rita at https://wa.me/375291803282. | The draft remains available for manual transfer. |
| 223 | Minsk | Select pickup | The draft names «Материк» and the «Садовый мир» side. | Other methods do not include this address. |

</frozen-after-approval>

## Code Map

- `site/src/styles/global.css` protects text with opaque blocks introduced in cf6a806. Keep `site/src/scripts/site.ts` canvas density, colours and layering.
- `site/src/components/Bear.astro` animates ten fruit every five seconds. Reuse the scene without duplicate SVG IDs.
- `site/src/lib/site.ts` holds contact links. `site/src/lib/delivery.ts` supplies the Minsk label to DeliveryOptions, Footer and the draft in scripts/order.ts. Remove the independent old directions in the order page and metadata.
- `site/src/pages/cart.astro` prepares the draft locally. Preserve manual paste and editable contact details.

## Tasks & Acceptance

**Execution**
- [x] Change text backing in `site/src/styles/global.css` and check captions, prices, phone numbers and logo with berries underneath.
- [x] Add motion and colour comparisons in `site/src/pages/prototypes.astro`, `site/src/styles/prototypes.css` and the existing bear component. Use the existing wordmark, digits and layout. Keep comparisons independent of real checkout.
- [x] Add WhatsApp in `site/src/lib/site.ts`, `site/src/components/Icon.astro`, `site/src/components/Social.astro` and `site/src/pages/cart.astro`. Update `site/src/components/OrderGuide.astro`, `site/src/pages/order.astro` and `site/src/data/faq.ts` consistently.
- [x] Correct `site/src/lib/delivery.ts`, the order page and FAQ. Put a short factual explanation by the contact links in `site/src/components/Footer.astro`.
- [x] Cover the new behaviour in `site/tests`. Update expectations that preserve superseded requirements.

**Acceptance Criteria**
- 224. When opening any page, the header and footer show WhatsApp alongside the other contacts without overflow.
- 225. When a draft is ready, three working messenger choices and explicit manual sending instructions are available.
- 226. When reviewing delivery, the Minsk landmark and side are prominent and the claim about pickup at the metro is absent everywhere.
- 227. When reading the planting FAQ, the season extends to late autumn, until November, subject to weather.
- 228. When reading the footer, visitors see that prices are informational and requests are confirmed by phone or message.
- 229. When comparing the wordmark, visitors see the original and a rainbow treatment of the lettering.
- 230. When comparing phones, visitors see red and bright green on equivalent backgrounds.
- 231. When pausing or toggling system preferences, examples follow the same motion rules as the demo.

## Implementation Notes
The implementation phase is local only. Publication and live checks follow review in the parent session.

## Plan Change Log

## Review Triage Log

Quick review. One medium finding, one low finding and one rejected finding.

1. Low, patch (228). The new notice confirms price and availability, but replacing the old footer sentence removed the explicit order confirmation. Preserve the approved wording and restore that sentence in the bottom row.
2. False (229). The requested change concerns the lettering of «Клубника» only. The original handwritten «Минск» and underline are intentionally red, as confirmed in the rendered comparison.
3. Medium, patch (221, 231). Geometry alone cannot detect clipping. Verify rendered berry pixels below the SVG, and test that the fruit itself stops during the global pause.

## Verification

- From site run `npm run check`, `npm run build` and `npx playwright test --workers=4`. Expect no failures.
- Check responsive rendering at 320, 390, 768, 1024, 1280 and 1440 px, animation in both preference states and after switching, the shopping draft and destinations without sending. Check built documents for stale pickup copy.
- Following review and push, wait for Pages, compare live resources against the local build and repeat browser checks. Keep registration, discussion and private evidence outside published files.

## Local results

The final Astro check and build passed. Playwright passed 161 tests and skipped five duplicate static checks on mobile. Checked 128 documents, 256 contact bars and all six target viewport widths. Reproduced the clipped berry before the change, then repeated the same frame and checked the visible berry. Both accepted review findings were fixed. A preliminary browser test followed the public WhatsApp link with only the nursery number. The final navigation test isolates the browser from the network and preserves the draft.
