@echo off
REM MoneyMap 4.0 - One-Click Launcher
REM Starts the backend (FastAPI) and frontend (Next.js) each in their own
REM window, waits a few seconds, then opens the app in your browser.

cd /d "%~dp0"

echo Starting MoneyMap backend...
start "MoneyMap Backend" cmd /k "cd backend && call venv\Scripts\activate && uvicorn main:app --reload --port 8000"

echo Starting MoneyMap frontend...
start "MoneyMap Frontend" cmd /k "npm run dev"

echo Waiting for servers to warm up...
timeout /t 6 /nobreak >nul

echo Opening MoneyMap in your browser...
start http://localhost:3000

echo.
echo MoneyMap is starting in two separate windows (Backend and Frontend).
echo Leave both of those windows open while you use the app.
echo You can close THIS window now.
pause
