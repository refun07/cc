# Booking Quote Recovery

Release: `booking-quote-recovery-20261209`

## Change

- Reject expired or malformed dates from restored browser drafts.
- Reconcile removed floors and guest counts against current centre capacity.
- Preserve valid saved choices; require explicit session selection when recovery is needed.
- Show corrective field messages and a retry control instead of one generic error.
- Use Bangladesh's calendar date for past-date availability.
- No backend, payment, pricing, or database schema changes.

## Verification

- 119 JavaScript library/translation tests passed; production build passed.
- Five focused recovery tests passed again before release.
- Browser fixture: expired draft rejected, removed floor corrected, guest count clamped; first synthetic network failure recovered through Retry without losing selection.
- Fixture quote: two requests, both floor 10 / 200 guests / 2026-12-17 morning. No invalid date submitted.
- Public quote matrix after deployment: 60 centre/floor/session combinations, zero errors.
- Live domain browser: restored stale draft showed recovery guidance; selecting 17 December 2026 morning at Siddiq Bazar reached event details with total BDT 18,624.38 and no quote error.
- No booking or payment submitted.

## Deployment Safety

- Serving baseline verified against document-requirements-20261209-r2.
- Backup: `/home/administrator/dscc-backups/booking-quote-recovery-20261209`.
- Database backup verified; all 48 business tables unchanged after release (26 users, zero bookings/payments).
- 406 installed frontend file hashes verified; assets installed before atomic index switch.
- Public domain index SHA256: `7975fbae40fbf54f34e18b20e03fef864bb04240e97b4b1cdc68163b43021de8`.
- Archive SHA256: `33a9dc9f6bb955f8a8cc0ddc2dfd53f85512e820b4313aac8e4c12c0bc62ac9f`.

The screenshot's original inputs were unavailable. Expired-date validation reproduced the same former generic error; future-date calculation succeeded before and after the fix. Physical iPhone testing was not performed in this change.
