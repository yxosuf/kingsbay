# Palma PMS — Master Todo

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
- [ ] 14-day trial, subscriptions (Starter / Pro $29 / Pro+ $69 per villa/month)
- [ ] Payment gateway (Stripe or PayHere tokens — never store card data)
- [ ] Founder console: MRR, plan/status changes with reason + `platform_audit_logs`

## Marketing
- [x] 22s motion-graphics promo video
- [ ] Fix video: "coming soon" on plans, real web address, vertical Reels version
- [ ] Landing page, Meta/Google ads, SEO
