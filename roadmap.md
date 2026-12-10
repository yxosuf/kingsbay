# Palma PMS — Master Todo

## Current continuation — setup and dashboard fixes
- [x] Save completed/skipped onboarding per user and wait for loaded properties before offering setup
- [x] Restore dashboard suggestion fallback and distinguish rule tips from AI results
- [x] Run regression tests and verify setup persistence through refresh and sign-in (139 tests passed; live test-company skip survived refresh and fresh sign-in)

## Current continuation — notification panel and sidebar
- [ ] Add scoped, device-local dismiss-read control without deleting full notification history
- [ ] Smooth sidebar expansion and labels while preserving the approved curved header
- [ ] Run regression tests and verify signed-in panel/history and sidebar behavior

## Current continuation — homepage flow and sidebar alignment
- [x] Keep logged-out visitors on `/` and redirect saved staff sessions to `/dashboard`
- [x] Point every staff dashboard link, shortcut and default-page setting to `/dashboard`
- [x] Center square sidebar icons, logo and profile control while preserving 200ms motion
- [x] Distinguish occupancy/pricing and guest-upsell AI panels with clear titles
- [x] Run 146 regression tests and verify both browser flows; collapsed icon, logo and profile centers measured at 0px offset

## Saved next work (separate follow-up sprints)
- [x] Public homepage with sign-in/sign-up, accurate product details and SEO
- [ ] Genuine 14-day trial and cost-based, feature-tier pricing; unlimited rooms and properties on every plan (final prices not agreed)
- [ ] Internal staff/owner/manager chat isolated by company and property
- [ ] Housekeeping "I Noticed" issue board visible to authorized owner/admin and manager
- [ ] Audit owner portfolio access and property-scoped staff permissions
- [ ] Security remediation stages: account cleanup, protected functions/RPCs, scoped room photos and signup sanitization (requires explicit security go-ahead)

## Agent integrations
- [x] Protected read-only company property/room MCP tools and browser property read tool
- [x] Consent and sign-in return checks, access regression tests, manifest extraction
- [ ] Republish to activate the new hosted revision (requires publishing)
- [ ] Complete external-client approval/denial round trip after publication

## Phase 1 — Identity & white-label portals
- [x] Multi-company isolation, roles via organization_members, plan gating
- [x] Palma PMS branding, per-company portals, passport upload + signature
- [x] 5 palettes × light/dark, sidebar hover + pin, account menu alignment
- [x] Kai Beach guest insert fix, room numbers unique per property
- [x] Security scan: 24 findings fixed
- [ ] Live guest test: register on /book/kings-bay, book, upload passport (needs user login)
- [ ] Live Kai Beach vs Kings Bay privacy + viewer read-only check
- [ ] Claim /platform: `platform_admins` table + owner email (needs owner email)
- [ ] Save theme/palette per user and keep last look on the device after logout
- [ ] Remaining security finding (1) + dependency updates + leaked password protection
- [ ] Onboarding wizard: friendly error messages instead of database errors

## Phase 2 — Pro: Dual-Shield OTA sync ($0 stack)
- [ ] Cloudflare Email Routing: `sync-{token}@inbound.palmapms.com` per property (no Gmail API — CASA audit too costly)
- [ ] Email Worker + postal-mime → edge function `/ingest/{token}` (logs + 200 first)
- [ ] Resolve token → org + property, check `org_has_plan('pro')` server-side
- [ ] Deterministic parsers: Booking.com, then Airbnb, then Agoda; AI fallback only for missing fields
- [ ] Handle new / modify / cancel events
- [ ] Idempotency: `webhook_deliveries` unique (ota_ref + message_id); return 5xx on failure so it retries
- [ ] Room-type mapping per OTA
- [ ] Needs Review queue: raw email, extracted fields, Accept / Remap / Reject
- [ ] iCal import cron + export feed per property, same blocking function
- [ ] Email vs iCal disagreement → review queue

## Phase 3 — Pro+: Autonomous co-pilot
- [ ] 8:00 AM morning briefing (Asia/Colombo)
- [ ] 48h pre-arrival concierge email
- [ ] Level-3 urgency alerts via free Telegram bot
- [ ] Dynamic yield / pricing suggestions
- [ ] Per-company AI assistant via RAG: org-scoped `embeddings` (pgvector) with RLS, house rules/FAQ/tone docs
- [ ] Start agent only after email + iCal agree for a full billing cycle

## Mail system (all parties)
- [ ] Guest lifecycle: booking voucher, pre-arrival, check-in link, post-stay feedback
- [ ] Shared property inbox for staff
- [ ] White-label templates per company (logo, header, reply-to)
- [ ] Staff/ops dispatch emails; platform → customer emails (trial, billing)
- [ ] /platform: customer list with owner emails and sync inbox addresses

## Phase 4 — Commercial
- [ ] 14-day trial, feature-based subscriptions (Starter / Pro / Pro+); unlimited rooms and properties, final prices pending cost review
- [ ] Payment gateway (Stripe or PayHere tokens — never store card data)
- [ ] Founder console: MRR, plan/status changes with reason + `platform_audit_logs`

## Marketing
- [x] 22s motion-graphics promo video
- [ ] Fix video: "coming soon" on plans, real web address, vertical Reels version
- [x] Landing page and homepage SEO
- [ ] Meta/Google ads
