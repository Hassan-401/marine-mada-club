# Marine Mada Football Academy — Website, Player Portal & Admin

Premium cinematic website + player-development platform for Marine Mada Football Academy (Alexandria).
Built with **Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger · Lenis**,
running on **Cloudflare Workers** (OpenNext adapter) with **D1** (database) and **R2** (uploaded media).

> Phase 1 delivered the frontend; Phase 2 (this version) moves all data to D1, adds real sign-in,
> persistent admin/coach edits with an audit log, invite links, rate limiting and permission-checked private media.

---

## Run it

```bash
npm install
npm run db:reset:local # create the local D1 database and load the demo data (first run, or to start over)
npm run dev            # http://localhost:3000 — uses the local D1/R2 in .wrangler/
```

| Area | URL | Demo access |
|---|---|---|
| Public website | `/` | — (intro film on the first visit; the club song plays on every visit) |
| Player Portal | `/portal` | "Player — Ahmed Mohamed" · phone `01000000101` |
| Coach Hub | `/admin` | "Coach — Karim Mostafa" · `01000000011` (scoped to U12 & U14) |
| Academy Admin | `/admin` | "Admin — Nadia Farouk" · `01000000001` |

Everyone signs in with a **mobile number + password**. Use the demo buttons on `/portal/login` (only shown while
`DEMO_MODE=1`) or the phones above with the seed password `demo1234` (override with `SEED_PASSWORD=… npm run db:seed:local`).
Players are `01000000101`…`01000000120`.

Other scripts: `npm run build`, `npm run typecheck`, `npm run lint`, `npm run media` (re-optimise source media),
`npm run db:migrate:local|remote`, `npm run db:seed:local|remote`, `npm run admin:create`,
`npm run cf:preview` (built Worker on the local D1/R2) / `npm run cf:deploy`.

The demo clock is pinned to **Fri 2 Oct 2026, 17:30** so "Tomorrow", countdowns and "next match" line up with the
seed. Build with `NEXT_PUBLIC_DEMO_CLOCK=0` once the academy's real data is in.

---

## Architecture

```
src/
  app/
    (site)/            Public website (home, about, programs, coaches, teams, matches, tournaments,
                       gallery, news, contact, register, book-a-trial) — rendered per request from D1
    portal/login       Shared sign-in
    portal/access/[t]  Invite / password-reset link → choose password
    api/media/[id]     Streams uploaded media from R2 (permission-checked for private items)
    api/admin/media    Admin upload → R2
    portal/(app)/      Player Portal (dashboard, development, goals, feedback, schedule,
                       attendance, matches, media, profile, notifications) — dynamic, no-store
    admin/             Admin + Coach dashboard (finance, players, parents, coaches, teams, training &
                       attendance, assessments, matches, tournaments, media, news,
                       notifications, applications, messages)
    actions/           Server Actions — auth, public forms, admin mutations (zod-validated, role-checked)
    sitemap.ts robots.ts icon.svg apple-icon.png not-found.tsx
  proxy.ts             Optimistic route gate for /portal & /admin (real checks happen in services)
  components/
    animations/        GSAP system: SmoothScroll (Lenis), Reveal, SplitReveal, MaskReveal, Parallax,
                       Counter, PitchLines, BallPath, HorizontalScroll, Magnetic, Cursor
    ui/                Design-system primitives (Button, Img, Icon, Logo/Crest, Form, Marquee, Video…)
    charts/            Lightweight SVG charts (LineChart, RadarChart, Ring, ProgressBar)
    public/            Website sections (home/*, matches/*, cards, PageHero, LocationBlock…)
    player/            PlayerProfileCard, PlayerAvatar, AttendanceCalendar (shared by site/portal/admin)
    media/             MediaCard (hover video preview), Lightbox, GalleryBrowser
    dashboard/         DashboardShell (sidebar ↔ drawer + mobile tab bar), DataTable (table ↔ cards),
                       Drawer, EntityForm, ResourceManager, Toast
    portal/ admin/ forms/
  services/            Read-models + authorization: auth · policies · public · portal · admin
  server/              db (D1 helpers) · repo (SQL → domain objects) · write · i18n (bilingual columns)
                       crypto (PBKDF2, tokens) · guard (rate limits, audit log) · invites · storage
  lib/                 site config, time, stats, calendar (.ics / Google), seo (JSON-LD), validation
  types/domain.ts      Domain model
db/migrations/         D1 schema
db/seed/               Demo dataset + Arabic map → db/seed.sql (scripts/seed-db.mjs)
scripts/create-admin.mjs     First administrator + one-time password link
scripts/optimize-media.mjs   AVIF/WebP + responsive widths + blur placeholders; intro/hero/gallery video encoding
```

### Languages (Arabic default · English)
- Arabic lives at the root (`/about`), English under `/en` (`/en/about`). `src/proxy.ts` rewrites unprefixed URLs to the
  internal `app/[lang]` route tree; `/ar/...` redirects to the canonical unprefixed URL. `hreflang` alternates + sitemap cover both.
- UI copy: `src/i18n/dictionaries/{en,ar,dash,time}.ts` (typed — `ar` must match `en`). Server components use
  `getI18n()` (reads the `[lang]` root param), client components `useDict()` / `useLocale()`; links use `@/i18n/Link`.
- Content: translatable D1 columns end in `_i18n` and hold `{"en": …, "ar": …}`. Pages read the request language and
  fall back to the other one; staff edits write the language they're working in and keep the other (`server/i18n.ts`).
- RTL: logical Tailwind utilities (`ms-`, `ps-`, `start-`), directional icons mirror automatically, Arabic display type
  uses Alexandria, and letter-spacing / character-splitting animations are disabled for Arabic.

### Members-only site, accounts & sign-up
- **The site is for members.** Visitors without a session only reach `/welcome` (reserve your place · sign in · create an
  account), `/signup`, the sign-in / password-link pages and QR links. `src/proxy.ts` bounces everything
  else to `/welcome`; the `(site)` layout re-checks the real session. robots/sitemap expose only `/welcome`.
- **Players:** 1) the quick "Reserve your place" form (name, birth year, phone) → Admin → Join requests. 2) The office calls
  the family and marks the booking **Approved** (its WhatsApp button sends the sign-up link). 3) The player creates the
  account at `/signup` **with the same phone number**: first & second name, birth date, position, optional medical notes,
  guardian's phone, player's phone, password. The player lands in their birth-year group, the guardian is stored as a
  contact, and the booking becomes "registered" (it can't be reused). `/register` redirects to `/signup`.
- **Admins** are the **owner** (`users.admin_level = 'owner'`, created by `admin:create`), **office** staff (`'office'`)
  or **media** staff (`'office'` + `admin_scope = 'media'`). Office admins do everything except staff logins (Coaches),
  Accounts & access and Site settings (`requireOwner`). Media staff only reach Media and News: `requireRole("admin")`
  keeps them out, and only gates that list `"media"` let them in.
- **Staff accounts are created by the owner** with a password (Coaches form, or Accounts & access for office/media); a
  dialog shows the number + password to copy or send on WhatsApp. There is no staff self-registration.
  Bulk option: `node scripts/set-passwords.mjs <file> --remote` sets passwords for existing staff accounts.
- Phones are normalised (`src/lib/phone.ts`): `+20 10…`, `0020…`, Arabic digits → `010…`. One account per number.
- Guardians are contact records only (Admin → Parents); they don't sign in.

### Club pages, photos, activities, receipts (migration 0004)
- **Members page** `/members`: `departments` + people in `staff` (`department_id`, `sort_order`), managed in Admin →
  Club members. A person whose phone matches an account shows that account's photo. Starting data: `db/seed/round6.sql`.
- **Profile photos**: `users.avatar_key` → R2 private bucket, resized in the browser (`src/lib/resizeImage.ts`) and
  served by `/api/files/avatar/<userId>` to signed-in members only. Anyone changes their own (Account settings); the
  owner can change anyone's (camera buttons in Accounts, Coaches, a player's page).
- **Age categories**: `programs.category_i18n`, edited by the owner in Site settings, shown under the home hero.
- **Other activities** `/activities`: `activities` (owner edits, image via `/api/files/activity/<id>`) and
  `activity_bookings` (one per member; owner and office follow them up in Admin → Other activities).
- **Receipts**: `/admin/finance/receipt/<paymentId>` — printable (A5) or "Save as PDF"; linked from every payment.
- The welcome page plays its own short clip (`public/media/audio/welcome-song.mp3`), separate from the club song.

### Player QR codes
Each player has a QR code (admin player page + the player's profile, with download/print). It encodes `/p/<player id>`,
which only redirects: admin/the player's coach → the player's file, the player → their profile, anyone else → sign in.

### Training reminders (Web Push)
- Players turn reminders on from the portal dashboard (one tap; on iPhone the portal must first be added to the home screen).
- A **cron trigger** (`wrangler.jsonc → triggers`, every 10 min, entry `worker.ts`) sends each scheduled session's reminder
  once, 5 hours before it starts (Cairo time), to the team's players, and adds it to their portal notifications
  (`src/server/reminders.ts`). Editing a session's time re-arms its reminder. Admin notifications are pushed too.
- Push is implemented on WebCrypto (`src/server/push.ts`, VAPID + aes128gcm). Keys: `node scripts/vapid-keys.mjs` →
  public key in `wrangler.jsonc` vars, private key in `.dev.vars` and `npx wrangler secret put VAPID_PRIVATE_KEY`.
- Test the cron locally: `npm run cf:build && npx wrangler dev --test-scheduled`, then open `/__scheduled`.

### Finance (admin only)
Admin → Finance: expected subscriptions vs collected, outstanding, expenses, monthly net and year to date, a 12-month
income/expenses chart, per-player status with "record payment" (cash, InstaPay, wallet, bank), custom monthly fees
(sibling discounts, scholarships) and expenses by category. Bookkeeping only — no online payment.

### Security model (enforced server-side, not just hidden in the UI)
- **Roles:** `admin` (everything), `coach` (only teams in `coach_teams`), `player` (only their own record, `players.user_id`).
- `services/policies.ts` → `assertCanViewPlayer`, `canEditPlayerRecords`, `canViewMedia`, notification audience rules.
  Every portal/admin read goes through these; changing a URL/ID to another child returns the same 403/404 as a missing record.
- Admin mutations (`app/actions/admin.ts`) re-check role + scope and validate with zod before writing.
- Public read-model never exposes DOB, parents, medical notes, assessments or private media; public squad lists show first name + initial only. No public player rankings — milestones only.
- Opaque random IDs, HttpOnly/SameSite session cookie, `noindex` + `no-store` headers on private areas.
- **Passwords:** PBKDF2-SHA256 (100k iterations). **Sessions:** random token in the cookie, only its SHA-256 in D1;
  suspending an account or setting a new password signs it out everywhere.
- **Accounts:** players sign up and wait for approval; coaches are added by the admin (one-time link, 7 days, sent by WhatsApp).
  "Forgot password" = the office issues a new link from the 🔗 button (players and coaches).
- **Rate limits** (D1): login 8/10 min per account + 20/10 min per IP; public forms 6/hour per IP.
- **Private media** lives in the `MEDIA_PRIVATE` bucket (no public URL) and is streamed by `/api/media/[id]` only to admins,
  coaches of the linked team, and the linked player; anything else gets 404. Seeded demo media still points at `/public`.
- Every staff write is one atomic D1 batch including an `audit_log` row.

---

## Production data
`db/seed/prod.ts` holds only what the club confirmed: the five birth-year groups (2007–09 … 2019–21), the staff with
sign-in (coach role, created "invited" — send each person their link from Admin → Coaches 🔗) and the administrative
staff shown on the website. Players, matches, news and finances are entered by the club. The owner's admin account is
created with `npm run admin:create -- --phone 01xxxxxxxxx --name "…" --remote`.
Club-managed extras: Admin → Site settings (intro video under the hero, address + map), Admin → Join requests (the
floating "Reserve your place" form), Admin → Admin staff. Real photos/videos only: every site image is a still taken
from the club's own videos (`scripts/optimize-media.mjs`).

- Local real data: delete `.wrangler/state/v3/d1`, `npm run db:migrate:local`, `npm run db:seed:prod`.
- Remote: drop the old tables, `npm run db:migrate:remote`, `npm run db:seed:prod -- --remote`.
- `DEMO_MODE` is `"0"` and the real clock is used. A demo copy needs `DEMO_MODE` `"1"`, the demo seed and `NEXT_PUBLIC_DEMO_CLOCK=1`.

## Deploying to Cloudflare
1. `npx wrangler login`, then `npx wrangler d1 create marine-mada-db` → paste the id into `wrangler.jsonc`.
2. `npx wrangler r2 bucket create` for `marine-mada-media-public`, `marine-mada-media-private`, `marine-mada-opennext-cache`.
3. `npm run db:migrate:remote`.
4. Either load the demo data (`npm run db:seed:remote`, for a review site) **or** start empty and create the real
   administrator: `npm run admin:create -- --phone 01xxxxxxxxx --name "…" --remote` → open the printed link to set the password.
5. For the real launch set `"DEMO_MODE": "0"` in `wrangler.jsonc` (hides one-click demo logins) and build with
   `NEXT_PUBLIC_DEMO_CLOCK=0`.
6. `npm run cf:deploy`. The domain **marinemadasc.com** (zone on the same Cloudflare account) is attached as a custom
   domain in `wrangler.jsonc` → `routes`; `NEXT_PUBLIC_SITE_URL` must match it (invite links, sitemap, QR codes).
   `worker.ts` 301-redirects `www.` and the old `*.workers.dev` address to it, so sign-ins live on one host.

## Brand
Colours come from the crest (maroon shield, gold lettering, cream field): ink `#070708`, maroon `#6b1424`,
gold `#d6b47c`, cream `#efe6d6`; signal red only for live/alerts. Type: Archivo (Latin) and Alexandria (Arabic) on a
restrained scale; cards share the `card` utility in `globals.css` (equal height, 2 per row on mobile, no text over images).
The crest is the club's original high-resolution PNG (`../LOGO transparent.png`); `node scripts/brand-assets.mjs` builds
the trimmed WebP sizes used by `components/ui/Logo.tsx` and every icon (favicon, apple-touch, PWA, push badge).
