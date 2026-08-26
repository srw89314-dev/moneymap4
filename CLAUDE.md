# MoneyMap 4.0 — Project Context for Claude Code

This file is read automatically by Claude Code at the start of every session.
It replaces the need to re-explain project history from the claude.ai chat
where this app was originally built.

## What this project is

MoneyMap is a personal financial operating system — dashboard, debt payoff
planner, budget, savings goals, income tracking, net worth, expense tracking,
and a financial calendar, all built as a real full-stack app (not a demo).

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
  this file without explicit confirmation.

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

## What's already built (working, tested by the user)

Dashboard (live data), Debt Center (full CRUD incl. edit, snowball/avalanche
payoff simulation), Emergency Fund, Budget Center, Savings Goals, Income
Center, Net Worth (auto-synced liabilities, manual snapshots), Expense
Tracker, Financial Calendar (recurring bills/paydays/subscriptions).

## What's next (in priority order, per user's plan)

1. Global "Quick Add" (currently a decorative dead button in the top bar)
2. Edit capability for remaining modules (only Debt Center has it so far —
   everything else is add/delete only)
3. Investments, Retirement modules
4. Credit Center, Insurance Review
5. Smart Alerts (proactive notices, e.g. "emergency fund dropped below X")
6. CSV export / data backup (before touching deployment)
7. Tax Center, Estate Planning, Document Vault, Financial Education
8. **Login + multi-user auth + cloud deployment** — explicitly saved for
   last, as a dedicated phase. This requires adding `user_id` to every
   table and updating every endpoint — don't attempt this incrementally
   alongside feature work; do it as one focused pass once the feature set
   is more complete.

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
