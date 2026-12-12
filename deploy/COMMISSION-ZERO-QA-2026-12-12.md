# Zero Commission Defaults and Admin Control

Release: `commission-zero-20261212`.

## Behavior

- All 10 existing centres now have commission_rate 0, including inactive centres.
- New-centre UI, admin create API, Eloquent model, database default, booking fallback and cost validation default to zero.
- Admin -> Community centres -> Commission % opens a per-centre rate editor (0-25%, 0.01 increments). The existing settlement rate endpoint remains the sole update API and is admin-only.
- Existing bookings and payments retain their saved fee/VAT/total. VAT stays 15% for new quotes. A previously quoted checkout remains subject to server price-change validation.

## Verification

- 190 backend tests, 2030 assertions passed. 119 frontend tests passed. Production build passed.
- Regression tests cover raw DB/model/API default 0, explicit null API rate, 15% VAT with zero commission, admin 0 -> 2.5 -> 0 changes, unchanged historical booking, invalid bounds, and forbidden customer/owner/caretaker/area-admin updates.
- Browser synthetic admin page: edit 0 to 2.5 then back to 0; updated values appeared in the centre list. Bangla modal visually inspected. No live commission was temporarily increased for QA.
- Live quote matrix: every public centre/floor/session checked for service_charge 0, commission_rate 0, and 15% VAT; no booking/payment created.
- Public domain index/AdminCentres/AdminSettlements asset checksums match release.
- Live admin page requires sign-in; authenticated live modal submission was not performed. Synthetic browser flow and real backend tests cover this control.

## Data Safety

- Backup: `/home/administrator/dscc-backups/commission-zero-20261212` (full database, previous code, full and scoped hashes, previous per-centre commission rates).
- Preflight verified all centre/floor breakdown allocations still fit with commission 0.
- Only `community_centres.commission_rate` was changed in existing business rows, using a transaction without touching timestamps. Default-only schema migration added to migration history.
- All 48 business tables match their pre-release snapshots when excluding only that deliberately changed column. 26 users, zero bookings/payments at release time.
- 411 deployed file hashes verified; frontend index installed last.
- Archive SHA256: `f0241360e15a5b8228cd5df6bdea275d13965cb4ef9ebb7c56e0a25256123eba`.
- Public index SHA256: `984bd89cd0ebb0389f954fc18b07dfb7236c3eca4905e87726460517b9889ead`.
