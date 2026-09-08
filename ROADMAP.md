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
      token via itsdangerous) — a stopgap, not the real multi-user system;
      see "Login + multi-user auth" below
- [x] Git hygiene fix (2026-09-08): real database file was accidentally
      committed and pushed; removed from tracking and scrubbed from history,
      `.gitignore` now excludes it going forward

## 🔜 Up Next (in priority order)

- [ ] Global Quick Add (currently a decorative dead button)
- [ ] Edit capability for remaining modules (only Debt Center has it so far)
- [ ] Credit Center
- [ ] Insurance Review
- [ ] Smart Alerts (proactive notices — e.g. "emergency fund dropped below X")
- [ ] CSV export / data backup (do before deployment work)
- [ ] Tax Center
- [ ] Estate Planning
- [ ] Document Vault
- [ ] Financial Education module
- [ ] Login + multi-user auth + cloud deployment
  - Saved for last, as one dedicated phase
  - Requires adding `user_id` to every table
  - Requires updating every endpoint
  - Do NOT attempt incrementally alongside other feature work
  - Deployment target: Netlify (frontend), Render (backend API), Neon
    (Postgres)

## 📌 Standing Rules (from CLAUDE.md)

- Keep changes small and testable — avoid big unreviewed batches
  (post-schemas.py-incident rule)
- No login/auth exists yet — fine for local single-user use, but mandatory
  before any deployment or remote/phone access
- Database file (`backend/data/moneymap.db`) — never delete or overwrite
  without explicit confirmation, and never let it get tracked by git
  (double-check `.gitignore` after adding any feature that writes local
  files)
- Project lives at `C:\Projects\moneymap4` (kept out of OneDrive to avoid
  sync-loop dev server issues)
- Design system: navy-black + brass/gold (`#C9A227`), Space Grotesk +
  JetBrains Mono — reuse existing gauge/visual language for new modules
  rather than inventing new styles
