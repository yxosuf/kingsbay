# Project memory

## Product intent & audience

- Palma PMS: property management system for villas and boutique hotels, evolving into a multi-company SaaS product.
- First customer: Kings Bay; each hotel company gets a fully isolated tenant (properties, rooms, staff, bookings, branded guest portals).
- Guest-facing portals live at `/book/<company>` with self check-in via QR codes, passports, and digital signatures.
- Core staff features: front desk (arrivals, check-in/out, payments, room moves), bookings with automatic double-booking prevention, housekeeping with checklists + photo proof, rate management, financial reporting in LKR with USD conversion, channel manager syncing Airbnb/Booking.com via calendar feeds.
- Guest side: branded booking portals plus guest portal (login, self check-in, digital signatures).
- Roadmap: email-based OTA booking sync, AI co-pilot for Pro+ tier (morning briefings, pricing suggestions), guest lifecycle email system, subscriptions/billing via Stripe or PayHere.

## Brand personality & voice

- User is friendly and informal (e.g., terms of endearment like "mi amor"); assistant keeps tone warm but professional — friendly without being overly personal.

## Visual design & UX direction

- Two distinct experiences: staff-side operational app and guest-facing branded portals (white-label per company).
- Default look: light "ClubM" theme; theme and palette are user-specific and now persist on the device after logout (account data still cleared on logout).
- Onboarding wizard errors should use friendly, human-readable messages (reuse the existing safe-error utility pattern), matching the app's overall friendly tone.

## Decisions, constraints & rationale

- Multi-tenancy with strict company-to-company data isolation enforced at the database level, not just application logic.
- Plan-based feature limits (Starter / Pro / Pro+) checked server-side.
- Staff roles control access.
- Currency: LKR primary, USD conversion supported.
- Project was originally built on Lovable: Supabase integration (including storage buckets) and env-based connection config already exist; env vars load only at server start, so preview crashes like "supabaseUrl is required" are resolved by a clean preview restart.
- User expects work delivered as a running preview.

## Open questions & assumptions

- Live guest test of the booking portal is pending.
- Security/dependency cleanup is in progress and considered urgent.
- Billing provider choice (Stripe vs PayHere) not yet finalized.
- Onboarding wizard welcome text still says "Kings Bay PMS" — needs renaming to "Palma PMS".
- Next candidate features: guest emails, OTA sync, billing; awaiting user's pick.