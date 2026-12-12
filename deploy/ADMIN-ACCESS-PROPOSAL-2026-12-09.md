# Admin Access Proposal

The supplied requirements ask for a custom admin/system URL suggestion, not an immediate authentication or DNS change.

## Proposed URLs

- Public customer portal: `https://iccms.dscc.gov.bd/`
- Staff-only portal option, subject to DSCC DNS/certificate approval: `https://staff.iccms.dscc.gov.bd/`
- Alternative without new DNS: a dedicated `/staff/login` entry point on the current host.

Changing or hiding a URL does not secure an admin panel. Keep server-side role and centre/area authorization on every endpoint regardless of which login page was used. Never embed a token or password in a URL.

## Recommended Controls Before Handover

1. Confirm DSCC's DNS, valid HTTPS and allowed callback hosts; do not replace a working payment callback URL without coordinating with ekPay.
2. Enforce multi-factor authentication for privileged users and rate-limit failed logins. Plan recovery codes and an audited recovery procedure before enabling MFA.
3. For office-only admin access, consider a DSCC-managed VPN/IP allowlist after confirming offsite support and emergency access requirements.
4. Use least-privilege roles and a separate admin login policy, short-lived sessions, audited impersonation and financial actions. Do not remove existing permissions or lock out staff without an approved rollout.
5. Configure monitored backups and restoration checks. Keep private NID and payment-slip files inaccessible without authenticated scoped downloads.

## This Release

No DNS, TLS, credential, MFA, IP allowlist or login route changes were applied. Existing staff access continues to work. These options require the system owner's infrastructure and access-policy decision; a custom URL alone is not presented as a completed security improvement.
