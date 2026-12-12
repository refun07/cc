# Approved Itemized Hall Pricing and Decorator Totals

Releases: `itemized-hall-pricing-20261212` and frontend-only `itemized-hall-pricing-20261212-r2`.

## Approval and Pricing Contract

The user explicitly approved replacing the previous inclusive allocation model with hall rent plus saved utilities plus 15% VAT on hall rent only, and applying the second Basabo floor's effective costs to the first floor. Commission stays 0 unless explicitly configured by admin. Existing saved bookings/payment records are not repriced.

- New quotes retain full hall rent, add each saved cost, and show hall-only VAT separately.
- Existing commission base (hall plus food) remains unchanged; utilities are not added to that commission base. VAT is now calculated only on hall rent as approved.
- Multi-date VAT/fee allocation reconciles to poisha. Combined totals above the database-supported monetary maximum are rejected.
- No historical bill snapshots are rewritten. New bill breakdown snapshots carry all cost/tax/fee lines; no schema migration was required.

## Basabo Correction

- Centre common costs were already populated. Floor 11 inherited them (`bill_items=null`), but floor 10 had an explicit empty override (`bill_items=[]`).
- With user approval, only floor 10's `bill_items` changed to null so both floors inherit the same saved common costs. No amounts, labels, capacities, prices, commissions or timestamps were overwritten.
- Owner floor editing now explicitly distinguishes inherited centre costs from a separate floor override.
- Both floors: morning hall 15,000 + costs 16,000 + VAT 2,250 = 33,250; evening hall 15,000 + costs 17,000 + VAT 2,250 = 34,250; full day hall 30,000 + costs 33,000 + VAT 4,500 = 67,500.

## Decorators

- Public decorator cards, selected booking decorator preview and owner estimate editor show session-specific estimated totals from stored items.
- Actual saved Basabo estimates: morning 34,200; evening 34,200; full day 68,400. These are not added to booking payable amounts.
- Missing costs are not silently treated as a complete zero estimate. Decimal totals use integer poisha.
- Booking detail links now navigate to the real public decorator section. Async-load hash scrolling and sticky-header clearance verified.

## Verification

- Full backend suite: 193 tests / 2070 assertions passed.
- Frontend library/translation suite: 123 tests passed. Production build passed; existing chunk/Browserslist warnings remain.
- New regressions cover additive utilities, hall-only VAT, floors, inheritance vs explicit empty override, decimal mixed-date reconciliation and saved-booking immutability; decorator tests cover totals, missing values, zero and decimal values.
- All 60 public centre/floor/session live quotes passed VAT, commission, full-hall-rent and line-total reconciliation checks. Both Basabo floors matched the stated totals.
- Live browser: selected future morning date; first and second floors both showed all five costs plus hall rent and VAT. Selecting the decorator did not increase the payable 33,250; separate estimate totals appeared.
- Live mobile screenshot at 375x812: bill and totals fit with no horizontal overflow (content/client width both 360). Public decorator navigation showed correct details/totals. Final anchored section top was 96px, clear of the sticky header.
- No live booking or payment submitted; no synthetic live accounts created.

## Release Safety

- Primary backup: `/home/administrator/dscc-backups/itemized-hall-pricing-20261212` (full DB and code, full and scoped row hashes, original floor costs).
- Primary release compared all 48 business tables while excluding only the explicitly approved floor 10 bill_items field. Every other row/field remained unchanged. 26 users / zero bookings / zero payments.
- 410 installed primary file hashes verified. Public domain index/CentreDetail/DecoratorEstimate/OwnerProfile/BillItemsEditor checksums matched.
- Follow-up backup: `/home/administrator/dscc-backups/itemized-hall-pricing-20261212-r2`; all 48 business tables unchanged during this frontend-only release. 408 installed frontend hashes verified.
- Final public index SHA256: `8606e811cc573b444fbf5e2642b179c989f0ba62fb97ff7b405336ce86348117`.
- Primary archive SHA256: `e1346b328c5cee84b114b9a293575313d89882fa0d05475a70c8f3c01399124e`.
- Follow-up archive SHA256: `737f92c00f943386c646258ebed112eefc296e76800d77a6ad788fba7e02e18a`.
