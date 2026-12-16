# Evaara Technology · WhatsApp Broadcast Studio

A state → district level broadcast dashboard for **Evaara Technology**
([evaara-tech.com](https://www.evaara-tech.com)) — a B2B seller of genuine
Apple / Samsung / OPPO / Google chargers, cables, earphones and AppleCare+ —
built on the Meta WhatsApp Cloud API model described in the project blueprint.
This repository is the **front end only**: every number, chart and status is demo
data, and the dashboard is ready to be wired to the ingestion API, queue and
webhook receiver you build later.

Branding, logo and product photography in `public/brand/` are © Evaara
Technology and are used here to skin the console (blue `#046bd2` palette,
"Evaara dealer network" hero, catalogue spotlight, product picker in the
composer, and Settings brand card). WhatsApp green is kept only inside the
message preview itself.

![Status](https://img.shields.io/badge/backend-not%20connected-b0751c) ![Stack](https://img.shields.io/badge/React%2019%20%2B%20TypeScript%20%2B%20Vite-046bd2)

---

## What is included

| Area | What you can do |
| --- | --- |
| **State / district targeting** | Pick a state (Maharashtra, Goa, Karnataka) and the district dropdown appears with the full master list — all 36 Maharashtra districts, 2 Goa and 31 Karnataka districts. |
| **State cards + district modal** | Click a state on the overview to open all its districts with contacts / delivered / opted-in counts, search, select-all and “continue to compose”. |
| **Excel upload** | Upload `.xlsx`, `.xls` or `.csv`. Columns are auto-detected, numbers are normalised to `91XXXXXXXXXX`, duplicates and invalid rows are reported, and opt-outs are preserved. A rejected-rows CSV can be exported. |
| **Consent model** | Every import lands as `Unknown` consent. Broadcast audiences only include `opted_in` contacts; `opted_out` contacts are suppressed across uploads. |
| **Broadcast composer** | Pick districts, choose an approved marketing template, preview the WhatsApp bubble, see eligible count, estimated Meta cost (₹0.8631 + 18% GST), daily-limit headroom, then queue or schedule. |
| **Analytics** | Attempted → delivered → read → replied funnel, delivery breakdown donut, 14-day trend, district leaderboard and a per-district table with read / reply rates. Export to CSV. |
| **Inbox** | Floating corner chat button opens a reply drawer. Full inbox page with conversation list, tags, quick replies, manual opt-out, and mock threads from interested shops. |
| **Settings** | Cloud API credentials mock, webhook URL, guardrail toggles (opt-in gate, STOP handling, auto-pause, retries), roles and demo reset. |
| **Deep links** | Pages are addressable: `/#overview`, `/#contacts`, `/#campaigns`, `/#analytics`, `/#inbox`, `/#settings`. |

Demo data (741 seeded shops across 69 districts) is generated deterministically and persisted in
`localStorage`. Resetting it from **Settings → Reset demo data** restores the seed.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npm run typecheck
```

Node 18+ is required. On Windows PowerShell, if `npm` is blocked by the execution policy, use
`npm.cmd` instead.

A ready-to-upload sheet is available at [`public/sample-contacts.csv`](public/sample-contacts.csv),
and the upload dialog can generate a sample on the fly.

---

## Excel import rules

The importer mirrors Stage 1 of the blueprint:

1. Read the first sheet of the workbook (SheetJS, loaded lazily so it is not in the initial bundle).
2. Map columns automatically — `Shop Name`, `Phone`, `State`, `District` — and allow manual remapping.
3. Normalise numbers: strip non-digits, drop a `91` country code or a leading `0`, then require a
   10-digit number starting 6–9, stored as `91XXXXXXXXXX`.
4. Match state and district against the master list, including common spellings and renames
   (`Bangalore → Bengaluru Urban`, `Panaji → North Goa`, `Sambhajinagar → Aurangabad`,
   `Dharashiv → Osmanabad`, …).
5. Reject with a reason: missing/invalid number, unknown state, district not in that state,
   duplicate inside the file, already in the database.
6. Preserve opt-outs: a number that previously replied STOP is never re-imported as a prospect.

Rows beyond 5,000 are trimmed; the UI is a demo, the real limits belong in the API.

---

## Project structure

```
src/
├─ App.tsx                 # shell, page switch, modal orchestration, FAB
├─ store.tsx               # app state, localStorage persistence, scoping, queue actions
├─ types.ts                # Contact, Campaign, Conversation, Template, …
├─ data/
│  ├─ regions.ts           # state + district master list and aliases
│  └─ mock.ts              # deterministic demo contacts, campaigns, trends, inbox, templates
├─ lib/
│  ├─ importer.ts          # phone normalisation, row analysis, column detection
│  ├─ stats.ts             # scope statistics and rates
│  ├─ format.ts            # INR / number / date / phone formatting
│  ├─ download.ts          # CSV export helpers
│  └─ rng.ts               # seeded PRNG
├─ components/             # Sidebar, Topbar, charts, modals, chat, badges
└─ pages/                  # Overview, Contacts, Campaigns, Analytics, Settings
```

### Where the backend plugs in

The screens map one-to-one to the pipeline in the blueprint:

| UI action | Future endpoint |
| --- | --- |
| Excel upload review | `POST /contacts/import` (server-side re-validation, dedupe, consent gate) |
| District counts / state cards | `GET /analytics/scope?state=&district=` |
| Queue broadcast | `POST /campaigns` (server applies opt-in filter and daily limit) |
| Delivery / read / reply metrics | `GET /analytics/campaigns/:id` fed by `/webhooks/whatsapp` |
| Inbox replies | `POST /messages/:conversationId/reply` (service messages, 1,000 free/month) |
| Settings | `PUT /settings/whatsapp` — keep tokens server-side only |

Recommended next steps: PostgreSQL/Supabase tables from Stage 2, a BullMQ + Redis queue, webhook
signature verification, and a cron that reconciles statuses. None of that is in this repo yet.

---

## Compliance notes (from the blueprint)

- A scraped list is a **prospect list**, not a broadcast list. Marketing sends are limited to
  opted-in numbers, and this filter must eventually live on the server, not in React.
- Every marketing template carries a “Reply STOP to opt out” instruction. STOP must apply
  permanently across campaigns and future uploads.
- Meta charges only for delivered messages; the composer estimate uses ₹0.8631 + 18% GST.
- Read receipts can be disabled, so read counts are a lower bound.
- The seeded numbers are fake and formatted as Indian mobiles — do not use them for real sends.

---

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | TypeScript check + production bundle in `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |

---

Built for the “WhatsApp Broadcast & State-District Analytics Platform” blueprint, v1.0 (16 Dec 2026).

# evaara-whatsapp-broadcast
