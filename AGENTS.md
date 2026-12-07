
## Multi-tenant (companies)
- Every staff user belongs to one company via `organization_members`; it is the only source of staff roles (`user_roles` is deprecated, never read or write it). Why: two role sources caused drift and cross-company leaks.
- Every property has `organization_id`; company isolation is enforced by RESTRICTIVE "Company isolation" RLS policies using `can_reach_property()` / `is_org_member()`. New property-scoped tables must get the same restrictive policy. Why: permissive role policies alone let admins of one company see another.
- Edge functions using the service role must check the caller's `organization_members.org_id` against the target property's company, and gated features must check `org_has_plan()` server-side. Why: service role bypasses RLS; UI plan locks are cosmetic.
- Plan order comes from `plan_rank()`, never enum order.
- Guest portals resolve an active organization by URL slug; one auth login has separate guest rows keyed by organization, and portal queries use that row. Why: guests can visit multiple businesses without sharing their profiles or booking history.
- Guest booking availability and quotes are database functions, and insert triggers enforce company matching, authoritative prices and discount usage. Why: client-supplied prices and own-booking visibility cannot safely determine inventory or totals.
- Private passport access is authorized through the photo's guest organization; guest uploads use organization-prefixed paths. Why: private buckets alone do not isolate companies.
- Do not cache authenticated database responses in the service worker; remount guest screens when the portal or login changes. Why: old cached responses or screen state can expose another company's data.
- Booking overlap writes serialize per room and apply the same blocking statuses as availability; overlap-detail RPCs require staff property access. Why: concurrent inserts and public conflict lookups must not double-book or leak guest names.
- Both passport upload functions consume a service-only atomic rate counter. Why: parallel uploads must not bypass the per-user upload cap.
- Database-function regression tests run in isolated PostgreSQL via PGlite and load migration functions. Why: verify runtime SQL and permissions without modifying production guest data.

## Agent integrations
- Author remote tools only in `src/lib/mcp`, letting the Vite MCP plugin generate the function; require caller OAuth, active company membership, explicit property scope and existing RLS, with no privileged database client. Why: assistants must never bypass tenant isolation.
- Browser tools live in the component owning the visible controls and use shared actions plus privacy-safe telemetry. Why: tools must match the current screen and permissions.
- Validate local OAuth return paths at sign-in and preserve them through signup and verification resend. Why: consent must resume without enabling external redirects.

## Staff onboarding
- Persist setup completion in user settings and evaluate onboarding only after the current user's settings and property list load successfully. Why: startup races and stale account state must not reopen setup for established businesses.

## Notification quick panel
- Dismiss only read notification IDs in device storage keyed by user and property scope; never delete history from the bell. Why: clearing a quick panel must not erase the full notification record or affect another account.
- Refresh the bell through its property-filtered query after realtime events and discard stale account/property responses. Why: events from a different selected property must not enter the visible panel.
