# MoneyMap 4.0 — Roadmap & Checklist

Check items off as you complete them. When starting a new Claude Code
session, point it at this file (or `CLAUDE.md`, which it reads
automatically) so it picks up right where things left off.

## 📋 Post-Launch Priority List (agreed 2026-09-09)

Sean asked for everything below to get built, in most-to-least-important
order. This supersedes the looser ordering further down this file where the
two disagree — treat this list as the actual work queue.

1. [x] **Data export / backup** — done 2026-09-09, see below.
2. [ ] Uptime monitoring (free ping service on `/api/health`)
3. [x] Edit capability for every user-entered record (completed 2026-10-23)
4. [x] Global Quick Add for expenses (completed 2026-10-23; works from every page)
5. [ ] PWA install support (add-to-home-screen on phone)
6. [ ] Next.js security patch bump (isolated version bump, own step)
7. [ ] Smart Alerts (rule-based proactive nudges)
8. [ ] Milestone celebrations + streaks (fun layer, rides on Smart Alerts)
9. [ ] What-if / scenario engine
10. [ ] Monthly recap / financial story narrative
11. [ ] Credit Center
12. [ ] Insurance Review
13. [ ] Tax Center
14. [ ] Estate Planning
15. [ ] Document Vault
16. [ ] Financial Education module
17. [ ] Multi-user auth / shared goals (relevant if Ashley joins later)
18. [ ] Ask-it-anything AI assistant
19. [ ] Load/fuzz testing hardening
20. [ ] Render paid tier decision (cost tradeoff, Sean's call)


## 🧾 Recurring budget items

**Status:** Core recurring-budget behavior implemented. Statement-file upload
and automatic transaction matching remain a separate future feature; the data
model keeps planned occurrences and actual payments separate so that work can
be added without redesigning recurring budgets.

### User experience

When adding or editing a budget item, include these recurrence fields:

- **Recurring:** on/off
- **Recurrence type:** `fixed` or `variable`
- **Frequency:** start with `monthly`; leave room for additional frequencies
  later without changing the meaning of existing records
- **Due day:** day of month, 1–31
- **Edit scope for an existing occurrence:** `this month only` or
  `this and future months`

Concrete acceptance example:

```text
expense name: Netflix
amount: $17.99
recurring: true
recurrence type: fixed
frequency: monthly
due day: 15
```

Creating that item means “plan $17.99 for Netflix on the 15th of every month.”
It does **not** mean the bill has already been paid.

### Fixed versus variable recurrence

- A **fixed** item repeats the same planned amount until the user changes the
  series. Netflix at $17.99 is the reference example.
- A **variable** item repeats as an estimate, because the real amount may
  change (for example, electricity). The next month starts with the template's
  expected amount, and changing one month's estimate must not silently rewrite
  the template or other months.
- Both types share the same recurrence schedule. The type controls how MoneyMap
  explains and treats the amount, not whether an occurrence is generated.

### Future-month budget generation

- Store one recurring-series/template record and create a separate occurrence
  for each budget month. Every occurrence must retain its series ID and budget
  month so it can be traced back to the template.
- Generate occurrences lazily when a month is opened or its budget is created,
  with an optional short look-ahead for calendar display. Generation must be
  idempotent: reopening or regenerating a month cannot create a second copy.
- Enforce one occurrence per recurring series per budget month. If a due day
  does not exist in a month (for example, day 31 in February), use that month's
  last calendar day.
- A newly created series begins with the selected start month; it must not
  rewrite closed or earlier months.

### Editing and ending a series

- **This month only:** update only the selected monthly occurrence and record
  that it is an override. Future months continue from the unchanged template.
- **This and future months:** update the recurring template from the selected
  month forward, regenerate only not-yet-paid future occurrences, and preserve
  earlier months as history.
- Ending/deleting a recurrence should offer the same scope. Never delete prior
  paid history as a side effect of stopping future plans.

### Financial Calendar integration, without duplicates

- The budget recurrence is the source of truth for its calendar due dates.
  Calendar entries should reference the recurring series and occurrence rather
  than creating an unrelated second recurring bill.
- Calendar synchronization must use a stable series/occurrence identifier and
  upsert behavior. Opening a month, editing a series, retrying a request, or
  importing a statement must not produce duplicate calendar events.
- If the calendar already contains an equivalent standalone recurring bill,
  MoneyMap should ask the user to link or keep it separate; it must not silently
  merge records based only on a matching name and amount.

### Planned versus paid

- A generated budget occurrence is **planned** money. It affects the month's
  budget and forecast but is not proof that cash moved.
- **Paid** is separate occurrence-level state, supported by either an explicit
  manual action or a linked imported transaction. Paying one month never marks
  the whole recurring series paid.
- Reports should keep planned amount, actual paid amount, paid date, and linked
  transaction distinct so estimates and real spending are not mixed together.

### Compatibility with upcoming statement imports

- A statement import creates actual transaction records; it must not create new
  recurring templates automatically or overwrite a user's recurrence rules.
- The importer may suggest a match between a transaction and an unpaid planned
  occurrence using merchant/name, amount tolerance, and a date window. The user
  can confirm or reject ambiguous matches, especially for variable bills.
- A confirmed match links the transaction to the occurrence, records the actual
  amount/date, and marks only that occurrence paid. Keep the original imported
  transaction and its source metadata intact for auditability.
- Re-importing the same statement or transaction must be idempotent. Use an
  import fingerprint/source ID plus the occurrence link so one real charge
  cannot be counted twice.
- Manual entries and imports must use the same matching/linking rules, allowing
  statement upload to be added later without redesigning recurring budgets.

### Definition of done for the later implementation PR

- [x] The Netflix example generates exactly one planned $17.99 occurrence,
      due on the 15th, in each eligible month.
- [x] Fixed and variable items behave as described above.
- [x] Month-only and future-series edits preserve the correct history.
- [x] Budget and calendar show one linked occurrence, not two copies.
- [x] Planned and paid values remain distinct.
- [ ] A simulated statement re-import does not duplicate a transaction,
      occurrence, calendar event, or expense total.
- [x] Backend tests cover month boundaries, due days 29–31, edit scopes,
      idempotent generation, and calendar synchronization.
- [ ] Add import-matching and statement re-import tests when statement upload
      is implemented.
- [ ] Frontend automated interaction tests cover the recurrence form,
      plain-language labels,
      edit-scope confirmation, and planned/paid display.


## ✅ Built & Verified

- [x] Dashboard (live data aggregation)
- [x] Debt Center (snowball/avalanche simulation, edit capability)
- [x] **Edit-everywhere consistency (2026-10-23).** User-entered expenses,
      standalone calendar events, income sources, savings goals and their
      contributions, investments, assets, emergency-fund transactions, debts,
      recurring budget occurrences, and module settings can all be corrected
      after creation. History-sensitive recurring-budget edits retain the
      separate “this month” and “this and future months” scopes.
- [x] **Expense Quick Add + recurring conversion (2026-10-23).** The global
      Quick Add button now opens a working expense form on desktop and mobile.
      New or existing expenses can be marked monthly recurring with fixed or
      variable behavior and a due day. The current expense stays an actual,
      paid transaction while future occurrences are planned through the
      existing Budget and Calendar series, avoiding duplicate spending.
- [x] Emergency Fund (milestone tracking, transaction log)
- [x] Budget Center (zero-based budgeting, donut chart)
- [x] Savings Goals (multi-goal, progress bars, target dates)
- [x] Income Center (multi-source, frequency normalization, Budget sync)
- [x] Net Worth (auto-synced liabilities, manual snapshots, trend chart)
- [x] Expense Tracker (monthly view, category breakdown)
- [x] Financial Calendar (recurring bills/paydays/subscriptions)
- [x] Investments (holdings, gain/loss, growth projection)
- [x] Retirement (growth projection, settings)
- [x] TanStack Query refactor across all pages
- [x] Password-gate login (single shared app password, backend-enforced
      token via itsdangerous)
- [x] Git hygiene fix (2026-09-08): real database file was accidentally
      committed and pushed; removed from tracking and scrubbed from history
- [x] **Mobile-responsive nav + dashboard grid (2026-09-08).**
      `components/layout/Sidebar.tsx` now hides behind a hamburger drawer
      below `md:` (slide-in panel + backdrop, closes on link tap or
      backdrop tap) and stays the normal fixed column at `md:` and up.
      `components/layout/TopBar.tsx` grows the hamburger button, collapses
      "Quick Add" to an icon-only button on small screens, and bumps all
      icon buttons from 36px to 40px for friendlier tap targets.
      `components/layout/AppShell.tsx` now owns the open/close state and
      passes it to both. `app/page.tsx`'s dashboard KPI grid changed from
      `grid-cols-2` (no responsive variant) to `grid-cols-1 sm:grid-cols-2`.
      Verified with a full `next build` (typecheck + production build, all
      13 routes) before these were sent back — not just eyeballed.
      Still worth 5 minutes on a real phone once deployed: the other module
      pages' `grid-cols-1 lg:grid-cols-N` layouts and the modals were
      already confirmed safe by the original audit and don't need rework,
      but a real-device glance never hurts. The gauge's fixed 220×220px SVG
      and the `viewport` meta-tag question from the original audit are
      still just minor/unverified, not blockers.
- [x] **Login rate-limiting (2026-09-08).** New `backend/rate_limit.py`:
      a simple in-memory per-IP lockout (5 failed attempts locks that IP
      out for 15 minutes, even from a subsequent correct password; a
      correct password before that resets the counter). Wired into
      `backend/routers/auth.py` via `X-Forwarded-For` (falls back to the
      raw socket IP if that header's absent). Deliberately no new
      dependency (no `slowapi`) — matches the "keep it simple" style of the
      rest of the auth system. Verified end-to-end with `TestClient`: 5
      wrong passwords → 429 lockout that blocks even the *correct*
      password; a clean first try still returns 200 normally; 2 wrong
      guesses followed by the right password still succeeds (counter
      resets on success, doesn't punish a couple of typos).
      Note: this state is in-process memory — it resets on a server
      restart and won't be shared across multiple server instances. Both
      are non-issues at MoneyMap's current scale (one Render instance, one
      password) — revisit only if that ever changes.

- [x] **LIVE deployment (2026-09-08/09).** Frontend on Netlify
      (https://moneymap4.netlify.app/), backend on Render, database on
      Neon Postgres. Real secrets (`APP_PASSWORD`, `SECRET_KEY`,
      `DATABASE_URL`, `FRONTEND_URL`) set directly on each platform's
      dashboard, never through chat or committed to git. Two real Render
      build failures hit and fixed along the way: missing env vars (fell
      back to a nonexistent local SQLite path) and a Python-version
      mismatch (Render's default 3.14 couldn't build `pydantic-core` from
      source — fixed with `backend/.python-version` pinned to `3.11`).
      Confirmed working end-to-end including on a real phone.
- [x] **Post-launch bugfix + stress test (2026-09-09, overnight).** Sean
      hit a "failed to fetch" error updating income on his phone and asked
      for a stress test. Found and fixed a real bug in `lib/api.ts`:
      `getExpenseSummary`, `getCalendarSummary`, and `getInvestmentSummary`
      used raw `fetch()` instead of the app's `apiFetch()` wrapper, so they
      never sent the auth token and would always 401 in production. Also
      added retry-with-backoff (2 retries, 4s/10s) to `apiFetch()` itself
      to ride out Render's free-tier cold start (50+ sec wake-up), the
      likely cause of the reported error. Wrote `backend/stress_test.py` —
      exercises every endpoint in every module against a real Postgres +
      real server; 55/55 checks passed clean. Fixed `lib/api.ts` was sent
      to `C:\PROJECTS\moneymap4\lib\api.ts` — **still needs a
      commit/push and a Netlify redeploy to go live.**
- [x] **Data export / backup (2026-09-09).** New `GET /api/export` endpoint
      (`backend/routers/export.py`) streams every table as a zip of CSVs —
      one file per module, read-only, never modifies anything. New
      `/settings` page (`app/settings/page.tsx`, linked from a new
      "Account" section in the sidebar) with a "Download Backup" button
      wired through a new `api.downloadBackup()` in `lib/api.ts`. Verified
      against a real server: correct headers, unauthenticated requests
      correctly rejected with 401, and CSV escaping checked against a
      description containing both a comma and embedded quotes. Full
      `next build` (all 16 routes, including the new `/settings` route)
      also verified clean. Same as the items above — **on Sean's laptop
      now, needs commit/push + redeploy.**

## 🔧 Housekeeping (low priority, not a blocker)

- [ ] `npm install` currently warns that `next@14.2.5` has a known security
      vulnerability with a patched version available (see
      https://nextjs.org/blog/security-update-2025-12-11). Worth a
      dedicated Next.js version bump at some point — do it as its own
      small, testable step (a major dependency bump is exactly the kind of
      change that deserves isolation, not bundling with feature work).
- [ ] Decide whether to move Render to a paid tier to eliminate cold-starts
      entirely, vs. relying on the retry mitigation above — a cost
      tradeoff for Sean to decide, not something to pick unilaterally.

## 🧭 Vision: Digital Financial Assistant (after going live)

Decided 2026-09-08. These three build on each other — same underlying
"reason over the user's real data" capability, three different surfaces.
Build in this order:

1. **Smart Alerts (rule-based).** No AI needed yet — deterministic checks:
   emergency fund below target, a budget category over, a bill due soon,
   debt payoff behind pace. Cheap, reliable, ships fast.
2. **Forecasting / what-if engine.** Generalize the projection pattern
   already proven in Investments, Retirement, and the debt payoff
   simulator into one scenario modeler: "what if income went up 10%,"
   "what if I paid an extra $300/month toward debt," "what if I bought a
   house at $X" — showing the ripple across the whole financial picture,
   not just one module. Still pure math, no AI API. Decided 2026-09-08:
   build narrow-first — start with the debt-extra-payment lever (closest
   to what already exists), then add income change, then a recurring
   expense change, then lump-sum moves (down payment, windfall) last,
   rather than designing all lever types up front. Each lever should show
   its ripple across modules (budget, net worth), not just its own module —
   that's the actual value over the single-module projections that already
   exist. Output: before/after comparison chart plus a couple of headline
   numbers (e.g. "debt-free 14 months sooner"), with save/name-able
   scenarios so a few can be compared without re-entering levers each time.
3. **Ask-it-anything assistant.** The big one: wire the backend to a real
   AI (e.g. Claude's API), give it safe/scoped access to pull the user's
   *actual* numbers when asked a question (function-calling / tool-use, so
   it answers from real data rather than guessing), and build a chat UI.
   Once this exists, upgrade the rule-based Smart Alerts from #1 into
   AI-generated coaching narratives using the same pipeline. Note for
   whoever builds this: this is meaningfully bigger than anything built so
   far, has an ongoing usage-based API cost, and means the user's financial
   data gets sent to the AI provider per question — the user has already
   consciously accepted that tradeoff for their own personal tool.

## 🔜 Other feature modules (ongoing, flexible order — can interleave with
   the vision phases above)

- [x] Global Quick Add for expenses
- [x] Edit capability for user-entered records across modules
- [ ] Credit Center
- [ ] Insurance Review
- [ ] CSV export / data backup
- [ ] Tax Center
- [ ] Estate Planning
- [ ] Document Vault
- [ ] Financial Education module

## 🔒 Login + multi-user auth (separate concern — only if this ever stops
   being single-user)

MoneyMap is explicitly single-user ("it's just going to be me using it" —
2026-09-08). The password-gate auth already built (plus the 2026-09-08
rate-limiting) is the right amount of protection for that. This item is
ONLY needed if the user ever wants other people to have separate accounts
on it — it is NOT a prerequisite for the single-user deployment above. If
it's ever needed: requires adding `user_id` to every table and updating
every endpoint — don't attempt incrementally alongside other feature work,
do it as one dedicated pass.

## 🚀 Deployment stack (for the single-user go-live above)

Netlify (frontend), Render (backend API), Neon (Postgres — Render's free
Postgres tier deletes itself after 30 days, Neon's does not). Migrating
from SQLite to Postgres needs its own careful pass (schema compatibility,
data migration) — don't treat it as a trivial connection-string swap.

## 📌 Standing Rules (from CLAUDE.md)

- Keep changes small and testable — avoid big unreviewed batches
  (post-schemas.py-incident rule)
- Database file (`backend/data/moneymap.db`) — never delete or overwrite
  without explicit confirmation, and never let it get tracked by git
  (double-check `.gitignore` after adding any feature that writes local
  files)
- Project lives at `C:\Projects\moneymap4` (kept out of OneDrive to avoid
  sync-loop dev server issues)
- Design system: navy-black + brass/gold (`#C9A227`), Space Grotesk +
  JetBrains Mono — reuse existing gauge/visual language for new modules
  rather than inventing new styles
