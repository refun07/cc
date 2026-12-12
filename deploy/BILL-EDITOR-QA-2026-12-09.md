# Cost Editor Experience

Release: `bill-editor-20261209` (frontend only).

- Shared cost editor: sequential item headings, separate 44px remove targets, clear required/optional names, three session amounts in one row, decimal keyboard hints and full-width add control.
- Names use two columns on larger screens and stack on small phones. Inputs remain 16px, 44px high; existing values, API shape and pricing behavior unchanged.
- Browser fixture at 375x812: Bangla layout visually inspected. Add, bilingual edit, decimal 125.50, zero amount, synthetic form submission and removal worked. Removing first item retained the second item's name and amounts. English switch retained values.
- At 320px viewport: document/client width both 305px (scrollbar excluded), no horizontal overflow; all inputs 44px high, 16px font. Desktop screenshot inspected at 1280x900.
- These were Chrome responsive tests, not physical iPhone tests. Synthetic Save only verified frontend payload, not a live business-data mutation.
- 119 JS library/translation tests passed. Production build passed; existing large-chunk/Browserslist warnings remain.
- Backup: `/home/administrator/dscc-backups/bill-editor-20261209`.
- 406 installed frontend hashes verified. Public domain index and `BillItemsEditor-Dxtj6dwx.js` hashes match the release.
- All 48 business tables unchanged after deployment (26 users, zero bookings/payments). No database or backend files changed; 15% VAT remains unchanged.
- Archive SHA256: `71b6f5a0164f596b6a4211fb90aba17cd47d6655069c104ddae954b42551086d`.
