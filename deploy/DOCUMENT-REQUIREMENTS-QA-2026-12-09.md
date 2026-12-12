# PDF Requirements: Implementation, QA and Deployment

## Sources and Confirmed Interpretation

- `/Users/refun/Desktop/সেন্টারের মূল্য সামনে থাকবে না.pdf`: all five pages visually reviewed. Text extraction was incomplete because of the source fonts, so the rendered pages were authoritative.
- `/Users/refun/Desktop/Application.pdf`: the single-page Bangla refund-application specimen was visually reviewed.
- User clarified that existing total prices must remain unchanged: cost items partition that total; they must not increase it. Sample amounts, sample centre names and sample VAT rates were not applied to live records.

## Implemented

1. Price-free discovery: centre cards, homepage feature image, live-search suggestions and non-booking centre details no longer render starting prices. The customer sees prices after choosing Book now and entering the booking flow. Public pricing APIs and price-sort/budget filters were not turned into an access-control mechanism.
2. Venue Profile and floor editors support editable cost names in English/Bangla and morning/evening/full-day amounts. Admin centre creation exposes the same editor. These amounts partition the existing inclusive payable total; the residual is hall rent. Negative/invalid values and allocations greater than the lowest configured regular/special-day total are rejected before saving. No example cost amounts were seeded.
3. New bookings retain immutable per-date/per-session bill-line snapshots. Each line list reconciles in cents to the existing price calculation, including existing internally accounted fees/tax. Quote, checkout, confirmation, invoice and operational booking preview show inclusive itemization instead of adding another visible VAT/service-charge line. Old records use a read-only inclusive fallback and are not backfilled or repriced.
4. Bills and session choices show morning 08:00-16:00, evening 16:00-00:00 and full day 08:00-00:00, following the source's day/evening times. Currency formatting preserves up to two decimal places instead of rounding away poisha.
5. Decorators have optional multi-item estimated-cost lists, separately priced by session. Public details explicitly label them estimates outside the booking bill. Booking calculation never consumes these values.
6. My Applications offers Generate application for eligible paid bookings. No record is pre-generated. Customer enters reason, refund method and account details; the backend captures authoritative booking/customer/payment snapshots. Generation is scoped to the owning customer and idempotent per booking; account details are encrypted at rest. Re-download uses the saved record. Generation does not cancel a booking, submit an office request, approve a refund or move money.
7. Admin Settlements contains a centre selector for generated customer refund applications only, with application download, payment/bill history and pagination. This is a separate archive, not an automatic payout or refund queue. API access is admin-only and rejects a missing centre filter.
8. The print copy follows the supplied Bangla specimen's addressee, subject, booking/refund account table, signature and attachments. It downloads as editable HTML with Print / Save as PDF; a normal synthetic sample was rendered as one A4 page with the existing one-inch print margins. Long submitted reasons may require additional pages rather than clipping.
9. The source requests an admin URL/security suggestion. `ADMIN-ACCESS-PROPOSAL-2026-12-09.md` proposes a staff hostname or login entry plus layered access controls. DNS, credentials, MFA, TLS and existing staff routes were intentionally not changed; a renamed URL alone is not represented as security.

## Verification

- Local backend: 186 tests / 1992 assertions passed.
- Isolated VM MySQL QA database: 186 tests / 1992 assertions passed.
- All frontend library/i18n tests: 114 passed.
- Production build passed. Existing large-chunk and old Browserslist-data warnings remain.
- New coverage checks unchanged payable amounts, exact item sums, immutable old booking snapshots, invalid allocation rejection, independent decorator estimates, encrypted/idempotent application creation, ownership and admin scope, bank-account-name validation and unpaid-booking rejection.
- The previous special-day quote test used dates that had become past; it now explicitly fixes the test clock to its original test date. Production date validation was not weakened.
- Synthetic browser fixture verified generate/download, generated-only admin archive, bill editor, bilingual session labels, exact poisha display and price-free cards. At a 390px viewport, document scroll width was 390px (no horizontal document overflow).
- Generated application was exported through Chrome print-to-PDF, inspected with Poppler and visually checked: final normal sample is one A4 page, with signature and attachment list on the same page and no clipping. This was desktop Chrome/browser emulation, not physical-device Safari proof.
- Live API/service QA used uniquely tagged synthetic records inside an outer transaction. It verified unchanged totals, itemized quote, immutable saved booking/payment values, over-allocation rejection, on-demand/idempotent application generation, account encryption and admin/customer scope. All test writes were rolled back. A first QA comparison incorrectly assumed MySQL JSON object key order; the comparator was corrected to semantic array equality and the full live test passed.
- Actual signed-out live browser showed no centre price on listing/detail, and showed price/session times after Book now. No real customer booking, payment or refund was submitted.

## Data Safety and Deployment

- Affected live PHP files were downloaded and diffed; only this task's changes were included. Existing unrelated working-tree changes were not reverted.
- Main release: `document-requirements-20261209.tar.gz`; archive SHA-256 `5a6ce5e0233d57b4d80caa801a53dd12f6f3d232f5164d30940ab5f8b080b7b1`. 421 file hashes verified.
- Additive migrations only: a new initially empty refund application table and nullable JSON bill/estimate/snapshot columns. Existing prices, tax/commission allocation, bookings, payments, identities, reports and assignments were not updated or deleted. Destructive migration rollback is refused; preserve database backups.
- Frontend copy follow-up: `document-requirements-20261209-r2.tar.gz`; archive SHA-256 `3fecac76bfd32f7a5efadac03fbf75ee03ef7aadcc42f3b5823a57b7ae436b7c`. 406 file hashes verified. It aligns the old policy copy with inclusive bill presentation; no second backend migration.
- Backups: `/home/administrator/dscc-backups/document-requirements-20261209` and corresponding `-r2` directory; database and serving code backed up before each release.
- Original 47-table business fingerprints matched after release and rollback-only QA: users 26, bookings 0, payments 0. Final 48-table baseline (including the empty new application table) also matched after the follow-up.
- Final public HTTPS index SHA-256: `92ae3fbb8618c92a410a295b2ed56d4d62cfcd22c542510ddaf689f4b97b6551`.
- Public `CentreDetail-DP4Z_i82.js` SHA-256 matched local build: `7543b583b176a9d7abf9f26d529e613e49c949caead3c11f06d25a2b063dd09e`.
- Screenshots: `tmp/pdfs/dec09/live-detail-price-hidden.png`, `live-booking-session-times.png`, `bill-editor-mobile-qa.png`. The editor screenshot is synthetic local QA, not populated live centre charges.
- Gateway credentials/configuration, COD policy, DNS and real transactions were not changed. No complete gateway round-trip is claimed.

## Next Operational Step

Owners/admins should enter each centre/floor's actual cost allocations and decorator estimates through the new editors. Until then the unchanged total is shown as inclusive hall rent; historical electricity/water/gas costs are not fabricated. Staff-hostname rollout requires a separate DSCC infrastructure/access-policy decision.
