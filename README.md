# Palma PMS

Multi-company property management SaaS for villas, boutique hotels and resorts. Kings Bay is customer #1 (not the product name). Each company is fully isolated; guests book through branded portals per company.

## What it does today
- **Bookings & availability:** full lifecycle (pending → confirmed → checked in → checked out, plus cancelled / no show / archived). Nights block `[check_in, check_out)`; checkout day never blocked. DB trigger prevents double-booking.
- **Front desk:** arrivals/departures board, check-in/out, payments, room moves, walk-ins, extend stay, speed mode.
- **Rooms & rates:** per-property rooms (room numbers unique per property), rate engine, rate calendar.
- **Guests:** profiles, local/international, VIP/blacklist, passport photos (private, company-partitioned), merge duplicates, retention (archive 1 month, soft delete 13 months), communication log. Lives under Settings → Guests.
- **Guest portals:** `/book/:orgSlug` and `/portal/:orgSlug` — registration, booking, QR/self check-in, digital signature, passport upload.
- **Housekeeping:** status board, checklists, photo proof, maintenance alerts, stock deduction.
- **Finance:** LKR stored, USD computed (hourly FX), double-entry ledger, surcharges, bank fees, reports.
- **Channel manager:** iCal import/export, OTA logs, simulation mode.
- **Multi-tenant:** organizations, roles from `organization_members` (admin, manager, front_desk, viewer), restrictive company-isolation RLS, server-side plan gating, `/platform` founder console.
- **UI:** 5 palettes (ClubM Classic default, Emerald Felt, Midnight, Crimson Room, Palma Brown) × light/dark/system; hover/pin sidebar; Cmd+K settings.

## Plans
| Plan | Sync | Extras |
|---|---|---|
| Starter | iCal | Manual operations |
| Pro | Email forwarding ingestion + iCal shield | Needs Review queue |
| Pro+ | Email + iCal (channel bridge later) | Autonomous co-pilot agent, per-company AI assistant |

## Tech
React 18 + Vite + Tailwind + TypeScript, Lovable Cloud (Postgres, RLS, auth, storage, edge functions), PGlite DB tests, Vitest.

## Development
```
bun install
bun run dev
bunx vitest run
```

See `roadmap.md` for the full todo list and `AGENTS.md` for architecture rules.
