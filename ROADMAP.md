# MoneyMap 4.0 — Roadmap & Checklist

Check items off as you complete them. When starting a new Claude Code
session, point it at this file (or `CLAUDE.md`, which it reads
automatically) so it picks up right where things left off.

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

## 🔧 Before Going Live (do this next — blocks deployment)

The user wants real "use it anywhere, phone and laptop" access soon. This
is a single-user deployment (see note under "Login + multi-user auth"
below) — it does NOT require the multi-user rebuild, just these fixes:

- [ ] **Mobile-responsive layout.** Audited 2026-09-08: `Sidebar.tsx` is a
      fixed `w-64` column with zero responsive behavior — on a phone this
      eats most of the screen. Needs a real responsive nav pattern
      (collapsible drawer behind a hamburger button, or a bottom tab bar,
      on small screens; keep the current fixed sidebar at `md:` and up).
      Also audit each module page and chart component (Recharts should use
      `ResponsiveContainer`) for fixed widths — the sidebar was the only
      thing checked so far, there may be more.
- [ ] **Rate-limit / lockout on login.** `backend/routers/auth.py` has no
      protection against repeated password guesses. Since this is one
      shared password guarding real financial data reachable from the
      internet, add a lockout or exponential backoff after N failed
      attempts (e.g. `slowapi`, or a simple in-memory/IP-based counter).
- [ ] **Set real secrets on the hosting platform** (not in git, not the
      placeholder values from `.env.example`): a real `APP_PASSWORD` the
      user picks, and a real `SECRET_KEY`. A strong `SECRET_KEY` was
      generated in the 2026-09-08 session — check with the user whether
      they've already put it in their local `backend/.env`.
- [ ] Then: deploy frontend to Netlify, backend to Render, database to
      Neon Postgres (see stack notes below) — single-user, password-gate
      auth as already built.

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
   not just one module. Still pure math, no AI API.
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
2026-09-08). The password-gate auth already built is the right amount of
protection for that. This item is ONLY needed if the user ever wants other
people to have separate accounts on it — it is NOT a prerequisite for the
single-user deployment above. If it's ever needed: requires adding
`user_id` to every table and updating every endpoint — don't attempt
incrementally alongside other feature work, do it as one dedicated pass.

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
