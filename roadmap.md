# Palma PMS rollout

- [x] Phase 1 implementation: Palma PMS staff branding; organization-specific guest URLs, profiles and booking isolation; company booking link.
- [x] Public portal, invalid slug, registration links, signed-in company settings, direct links and refresh checks; date, rate and portal tests passed.
- [x] Isolated PostgreSQL tests added for guest prices, company isolation, checkout-day availability, blocking statuses, private photos and upload limits; fixed availability SQL failure, conflict-detail access and passport safeguards.
- [x] Viewer read/write policy regression checks passed in isolated PostgreSQL; staff new-booking page and company settings verified with refreshed sign-in, direct URL and refresh; 75 tests passed.
- [ ] Guest booking and passport browser checks — guest-session mint is unavailable; continue other verification rather than pause the rollout.
- [ ] Platform owner access — blocked until the owner identifies their account.
- [ ] Phase 2: Reliable Pro email ingestion with forwarding setup, reconciliation, retries and review queue.
- [ ] Phase 3: Pro+ agent with company-scoped recommendations, approvals, activity logs and usage limits.
- [ ] Phase 4: Subscription billing, onboarding polish and production readiness checks.