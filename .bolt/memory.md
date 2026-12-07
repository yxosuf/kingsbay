# Project memory

## Product intent & audience

- Palma PMS: multi-tenant, multi-property Hotel & Villa PMS (SaaS); Kings Bay is client #1, not the platform name.
- Isolated tenant per hotel company; guest portals at `/book/:orgSlug` and `/portal/:orgSlug`.
- Core staff features: front desk, bookings with double-booking prevention, housekeeping (checklists + photo proof), rate management, financial reporting (LKR base, USD computed on the fly), OTA ingestion, guest lifecycle messaging.
- Master development plan exists with 5 sprints: (1) brand/UI polish — done, (2) security hardening, (3) dual-shield OTA ingestion (email routing + 2-way iCal, Pro tier), (4) autonomous co-pilot & communications (Pro+), (5) commercial SaaS & founder console (`/platform` super-admin dashboard).
- Public marketing homepage now exists at `/` (visitors); logged-in staff land on the dashboard, which also lives at `/dashboard`.

## Brand personality & voice

- Warm, friendly but professional tone; assistant matches user's informal style without being overly personal.
- User writes informally and affectionately (e.g. "mi amor"); matching that register is acceptable.

## Visual design & UX direction

- Two experiences: staff-side operational app + white-label guest portals + a public marketing site.
- Floating curved glass `AppHeader`: detached with `mx-4 my-3`, `rounded-2xl`, frosted glass (`bg-card/80 backdrop-blur-md border-border/50`); live Sri Lanka time capsule badge with pulsing green dot; capsule-styled property switcher.
- Dashboard AI Suggestion widget shows a default state with proactive operational tips (room allocation, booking pace, upsells) instead of vanishing when empty; labels indicate source ("AI" vs "Smart Rules").
- Light "ClubM" theme default; theme persists per device after logout.
- Friendly, human-readable error messages via the safe-error utility pattern.
- Landing page pattern: hero ("The Modern Operating System for Boutique Hotels & Luxury Villas", resort photo, 14-day-free-trial badge), trial/sign-in CTAs, six feature showcases, three-tier pricing with "Most Popular" highlight and "unlimited rooms" messaging; SEO tags + JSON-LD structured data.

## Decisions, constraints & rationale

- Booking date logic (critical): nights blocked on half-open interval `[check_in, check_out)`; never block checkout date; parse dates as local components (`new Date(year, month-1, day)`), never `new Date('YYYY-MM-DD')`; timezone Asia/Colombo. Blocking statuses only: `confirmed`, `checked_in`, `pending`, `needs_review` (unexpired hold).
- Multi-tenant isolation via `organization_members`, `property_id` on all tables, restrictive RLS (`can_reach_property` / `is_org_member`); room numbers unique per property; guests scoped to `organization_id`.
- Currency: LKR stored, USD via `fx_usd_lkr_rate`; no raw card data — gateway tokens only.
- Plan tiers: Starter $29 / Pro $69 / Pro+ $129 per villa/mo; 14-day trial; server-side checks via `org_has_plan`.
- Security posture: purge pentest test accounts; authorize `clear_property_data`; revoke anon EXECUTE on internal RPCs; edge functions use `supabase.auth.getUser(token)` (401 on failure); cron functions require `CRON_SECRET` Bearer; storage path isolation on `room-photos` (`{property_id}/*`); sanitize `full_name` in user-creation triggers.
- Default AI model: Anthropic Claude Haiku via AI Gateway; BYOK settings tab for external providers.
- OTA ingestion: Cloudflare Email Routing (`sync-{token}@inbound.palmapms.com` per property), regex parsers first with LLM fallback, idempotency via `webhook_deliveries` on `(ota_ref, message_id)`, "Needs Review" queue (Accept/Remap/Reject), per-room authenticated iCal export + cron import with discrepancy flagging.
- Pro+ tier: daily 8:00 AM executive briefing, branded lifecycle emails, Level-3 urgent alerts via Telegram bot.
- Originally built on Lovable: Supabase env-based config loads only at server start — "supabaseUrl is required" crash mitigated by clean preview restart; startup crash path inspected and considered resolved in fresh build.
- Route guarding pattern: public routes render for visitors; authenticated-user check must use context inside the router (wrapper component pattern).
- User expects a running preview at all times.

## Open questions & assumptions

- Landing page built and verified: 143 tests pass, build clean.
- Next on user's priority list: Housekeeping "I Noticed" maintenance board (Open / In Progress / Fixed tracking), then internal staff chat.
- Sprint 2 (security hardening) still pending after priority items.
- Billing provider choice (Stripe vs PayHere) still not finalized.
- Live guest test of the booking portal still pending.