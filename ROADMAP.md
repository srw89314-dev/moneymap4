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
3. [ ] Edit capability for every module (only Debt Center has it)
4. [ ] Global Quick Add (currently a decorative dead button)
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

## ✅ Built & Verified

- [x] Dashboard (live data aggregation)
- [x] Debt Center (snowball/avalanche simulation, edit capability)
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

- [ ] Global Quick Add (currently a decorative dead button)
- [ ] Edit capability for remaining modules (only Debt Center has it so far)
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
