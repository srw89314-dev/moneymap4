# MoneyMap 4.0 — Project Context for Claude Code

This file is read automatically by Claude Code at the start of every session.
It replaces the need to re-explain project history from the claude.ai chat
where this app was originally built.

## What this project is

MoneyMap is a personal financial operating system — dashboard, debt payoff
planner, budget, savings goals, income tracking, net worth, expense tracking,
investments, retirement planning, and a financial calendar, all built as a
real full-stack app (not a demo). It is currently single-user, for the
project owner's own use only.

Long-term vision (from the original project brief): a platform in the spirit
of YNAB / Monarch / Empower, with a distinctive "Bruce Wayne financial
command center" premium dark aesthetic — not a generic AI-generated look.

**Important context on ambition:** the user has expressed interest in this
eventually being a big commercial success ("sell it for a billion dollars").
Be encouraging about building something genuinely excellent, but stay
grounded and honest about realistic scope — don't validate unrealistic
outcome framing. Building a great, real product is a worthy goal on its own.

## Tech stack

- **Frontend:** Next.js 14 (App Router) + TypeScript + Tailwind CSS +
  Framer Motion + Recharts + TanStack Query (React Query) + lucide-react icons
- **Backend:** FastAPI (Python) + SQLAlchemy ORM
- **Database:** SQLite (file at `backend/data/moneymap.db`) — this file is
  the user's real data. NEVER delete, overwrite, or instruct deletion of
  this file without explicit confirmation. **It must also never be
  committed to git — see Known past mistakes, #4.**

## Design system (defined in `tailwind.config.ts`)

- Background `#0B0F1A`, card surface `#131826`, border `#1E2536`
- Text: primary `#E8EBF2`, muted `#8B93A7`, faint `#5B6478`
- Signature accent: brass/gold `#C9A227` (soft `#E4C866`, dim `#8A7220`) —
  deliberately not a generic neon green/blue
- Positive `#35D0BA` (muted teal), Negative `#F1717A` (muted red)
- Fonts: Space Grotesk (display/headers), Inter (body), JetBrains Mono
  (numbers/data)
- Signature UI element: circular "instrument panel" gauge with tick marks
  (see `components/dashboard/FinancialGradeGauge.tsx`) — reuse this visual
  language for future gauges rather than inventing new styles

## Architecture conventions established so far

- Each module = one FastAPI router in `backend/routers/`, registered in
  `backend/main.py`
- Each module has: SQLAlchemy model(s) in `models.py`, Pydantic schemas in
  `schemas.py`, a router file, matching TypeScript types + fetch functions in
  `lib/api.ts`, and a page in `app/<module>/page.tsx`
- Frontend data fetching uses **TanStack Query** (`useQuery`/`useMutation`)
  — this was a deliberate refactor from manual `useEffect`/`useState`, done
  across all existing pages. New pages should follow this pattern, not the
  old manual-fetch pattern.
- `components/Providers.tsx` wraps the app in `QueryClientProvider`
  (`retry: false` by default — many endpoints legitimately 404 when no data
  exists yet, and that shouldn't trigger retries)
- Modules cross-reference each other's real data rather than duplicating
  entry: Net Worth pulls liabilities live from the Debt Center's debts table
  (not a separate liabilities table); the Dashboard aggregates Debt/Emergency
  Fund/Budget/Net Worth summaries rather than storing its own numbers;
  Income Center has a "Sync to Budget" action that pushes into Budget's
  income setting.
- Auth is a password gate (single shared `APP_PASSWORD`, not per-user
  accounts) enforced by the backend, issuing a signed token via
  `itsdangerous`. `components/AuthGuard.tsx` wraps protected pages on the
  frontend; `backend/auth.py` + `backend/routers/auth.py` handle the
  backend side. This is intentionally NOT the multi-user system described
  in "What's next" below — it's just enough to keep the app from being
  wide open if it's ever reachable outside localhost.

## Known past mistakes — avoid repeating these

1. **A schemas.py merge bug** broke the backend once: an edit accidentally
   spliced two unrelated Pydantic classes together. Always re-read a file
   (or diff carefully) after editing shared files like `schemas.py` before
   considering a change done — don't assume a str-replace-style edit landed
   cleanly without verifying the class boundaries are intact.
2. **The user's project folder was originally inside OneDrive**
   (`OneDrive\Desktop\moneymap4`), which caused constant dev-server reload
   loops because OneDrive sync touched files continuously. It now lives at
   `C:\Projects\moneymap4`, outside any cloud-synced folder. Never suggest
   moving it back into a synced folder (OneDrive/Google Drive/Dropbox) for
   the live project.
3. Sidebar links must exactly match route folder names in `app/` — a past
   mismatch (`/savings` vs `/savings-goals`) caused a broken nav link.
4. **The real `backend/data/moneymap.db` file was accidentally committed**
   in the project's first git commit and pushed to GitHub before anyone
   caught it (fixed 2026-09-08 via `git rm --cached` + amending that commit
   + a force-push). `.gitignore` now explicitly excludes
   `backend/data/*.db`. Before ever running `git add .` or similar broad
   staging, especially after adding a feature that writes new local files
   (exports, caches, logs, generated reports), double-check `.gitignore`
   actually covers them — don't assume it does.

## What's already built (working, tested by the user)

Dashboard (live data), Debt Center (full CRUD incl. edit, snowball/avalanche
payoff simulation), Emergency Fund, Budget Center, Savings Goals, Income
Center, Net Worth (auto-synced liabilities, manual snapshots), Expense
Tracker, Financial Calendar (recurring bills/paydays/subscriptions),
Investments (holdings, gain/loss, growth projection), Retirement (growth
projection, settings), and a password-gate login system protecting the app.

## What's next

**`ROADMAP.md` is the up-to-date source of truth for order and detail —
read it, don't rely on a summary here.** As of 2026-09-08, the shape of the
plan is:

1. **Before Going Live** (blocking, do first): fix the sidebar/nav so it's
   actually usable on a phone (currently a fixed-width column with zero
   responsive behavior — see `components/layout/Sidebar.tsx`), add
   rate-limiting to the login endpoint, confirm real secrets are set on the
   host, then deploy (Netlify + Render + Neon).
2. **Vision: Digital Financial Assistant**, decided 2026-09-08 — build in
   order: rule-based Smart Alerts → a general forecasting/what-if engine
   (generalizes the projection pattern already in Investments/Retirement/
   debt payoff) → an AI-backed ask-it-anything assistant that reasons over
   the user's real data (this last one is a meaningfully bigger lift than
   anything built so far — real LLM API integration, ongoing usage cost,
   and the user's financial data gets sent to that API per question; the
   user has consciously accepted that tradeoff for their own tool).
3. Remaining feature modules (Quick Add, edit-everywhere, Credit Center,
   Insurance, CSV export, Tax Center, Estate Planning, Document Vault,
   Financial Education) — flexible order, can interleave with #2.

**Important distinction:** the deployment in #1 is single-user (the
existing password gate is sufficient for it) and does NOT require the
multi-user/`user_id`-per-table rebuild — that's a separate, optional item,
only needed if this ever stops being a single-user tool. Don't conflate
the two like earlier versions of this file did.

## Working style the user is used to

- The user is non-technical and has been learning terminal/Git/Python/Node
  basics from scratch through this project — explain things in plain
  language, don't assume familiarity with dev tooling concepts.
- Prefers small, testable increments over huge unreviewed batches — this is
  a deliberate choice made after the schemas.py incident, not just a default.
- User preference: "aim for the best possible, premium version of
  everything" — but has also been told directly (and has accepted) that a
  local hobby project realistically becoming a billion-dollar acquisition
  target is not a grounded expectation. Keep encouragement genuine and
  effort-quality-focused rather than feeding that specific fantasy.
- The user also works from a separate Cowork (claude.ai) project for
  planning, docs, and lightweight file/deployment-dashboard work. That
  environment has file access to this folder and can control apps on
  screen, but has no real terminal — it can't run npm/git/python directly.
  Hands-on feature development happens here, in Claude Code, with real
  terminal access. If picking up work described as "in progress from
  Cowork," check this file and ROADMAP.md first for what was actually done
  versus just discussed.
