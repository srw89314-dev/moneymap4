# MoneyMap 4.0

## ⚠️ One-time extra step for this update

This update adds a new package (`@tanstack/react-query`) for smarter data
fetching under the hood. After extracting the files as usual, you need to run
one extra command before starting the app:

1. Open a PowerShell window in `C:\Projects\moneymap4` (Shift+right-click →
   "Open PowerShell window here").
2. Run:
   ```
   npm install
   ```
3. Wait for it to finish, then double-click `Start MoneyMap.bat` as usual.

You only need to do this `npm install` step this one time — future updates
go back to the normal "extract and replace" process unless I mention a new
package again.

## Updating MoneyMap when I give you a new zip (do this every time)

Good news: this is simpler than it might have seemed. Every zip I give you
**never includes** your database, your installed packages (`venv`,
`node_modules`), or anything else personal to your machine — only code files.
That means you can safely extract a new zip **directly on top of** your
existing project folder, and it will only touch the files that actually
changed. Nothing personal gets deleted or overwritten.

1. Download the new zip to your **Downloads** folder — don't open/extract it
   yet.
2. Right-click it → **Extract All...**
3. A small window pops up showing where it'll extract to (usually your
   Downloads folder by default) — **click Browse** and navigate instead to
   `C:\Projects\moneymap4` (your actual project folder), then click **Select
   Folder**.
4. Click **Extract**.
5. Windows will notice this folder already has files and ask something like
   **"Replace or Skip Files"** — choose **"Replace the files in the
   destination"** (there's usually a checkbox to apply this to everything,
   check it if you see one).
6. Double-click **`Start MoneyMap.bat`** to relaunch with the update.

That's the whole process going forward — no more picking individual files.

## The easy way to start MoneyMap (do this every time)

1. Open the `moneymap4` folder in File Explorer.
2. Double-click **`Start MoneyMap.bat`**.
3. If Windows shows a blue "Windows protected your PC" screen — this happens
   because the file was downloaded from the internet, it's normal and safe.
   Click **"More info"**, then click **"Run anyway"**.
4. Two black windows will pop open automatically (the backend and the
   frontend) — you can ignore/minimize them, just don't close them.
5. After a few seconds, your browser will open MoneyMap automatically at
   `localhost:3000`.

When you're done for the day, just close those two black windows (or close
your computer as normal) — nothing needs to be "shut down" carefully.

You only need the manual step-by-step setup below the first time, or if
something ever needs troubleshooting.

---

# MoneyMap 4.0 — Piece 2: Backend + Debt Center

This build adds a real backend (FastAPI + SQLite) and the first fully
functional page: the **Debt Center**. You can now add real debts, and it
calculates a live snowball vs. avalanche payoff plan, debt-free date,
interest saved, and a Debt Freedom Score — all from your own numbers.

## What's new in this piece

**Backend** (`backend/` folder):
- `main.py` — the FastAPI app itself
- `models.py` — the Debt database table definition
- `calculations.py` — the actual snowball/avalanche math engine
- `routers/debts.py` — the API endpoints (add, edit, delete, and the
  `/summary` endpoint that runs the payoff simulation)
- `data/moneymap.db` — a SQLite file that gets created automatically the
  first time you run it. This is your actual database — back this file up
  once you have real data in it.

**Frontend**:
- `app/debt/page.tsx` — the Debt Center page
- `components/debt/` — the debt card, "add debt" form, payoff chart, and
  strategy toggle

## Running it — two things need to run at the same time

Think of it like this: the **backend** is the "brain" that does the math and
stores your data. The **frontend** is the "face" you actually look at in your
browser. Both need to be running, in two separate terminal windows, at the
same time.

### Terminal 1: the backend

1. Open File Explorer and navigate into `moneymap4/backend` (inside the
   project folder you already have).
2. Same as before: click an empty spot in that folder window, hold **Shift**,
   right-click, choose **"Open PowerShell window here"**.
3. First, you need Python installed. If you don't already have it, go to
   **python.org/downloads**, click the big yellow "Download Python" button,
   run the installer, and — important — check the box that says **"Add
   python.exe to PATH"** on the very first screen before clicking Install.
4. Back in your PowerShell window (in the `backend` folder), create an
   isolated Python environment so these packages don't clash with anything
   else on your computer:
   ```
   python -m venv venv
   ```
5. Activate it:
   ```
   venv\Scripts\activate
   ```
   Your prompt should now show `(venv)` at the start of the line.
6. Install the backend's dependencies:
   ```
   pip install -r requirements.txt
   ```
7. Start the backend server:
   ```
   uvicorn main:app --reload --port 8000
   ```
   You should see a line like `Uvicorn running on http://127.0.0.1:8000`.
   **Leave this window open** — this is your "brain," running in the
   background.

### Terminal 2: the frontend

This is the same as before:
1. Open a **second, separate** PowerShell window inside the main
   `moneymap4` folder (not the `backend` subfolder).
2. Run:
   ```
   npm run dev
   ```
3. Open `localhost:3000` in your browser, and click **"Debt Center"** in the
   sidebar.

If the Debt Center page shows an error about not reaching the backend, check
that Terminal 1 is still open and showing "Uvicorn running" — that's the
most common cause.

## What's next (Piece 3)

- Emergency Fund page, wired up the same real way
- Budget Center
- Persisting the Dashboard's numbers so they pull from your real debt data
  instead of the placeholder figures still hardcoded there
