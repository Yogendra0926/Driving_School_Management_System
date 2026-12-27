# Quality checks

Tests require a local development .env ending in /drivora_demo and a separate disposable drivora_test database with the same credentials. The test harness refuses other modes, switches the schema to drivora_test and disables live Brevo and Gemini calls. The OTP tests use a temporary database and simulated Brevo transport. The suite resets the test schema's business data. Never use either demo name for production.

Windows from the root after installation

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m pytest -q
..\.venv\Scripts\ruff.exe check .
Set-Location ../frontend
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test -- --workers=1
```

Linux with the virtual environment active

```bash
cd backend
python -m pytest -q
ruff check .
cd ../frontend
npm run lint
npm run build
npx playwright install --with-deps chromium
npm test -- --workers=1
```

Playwright requires the API and UI on localhost ports 8000 and 3000 and a freshly seeded demo. It uses synthetic accounts and creates a future booking which is then cancelled. Screenshots are stored in the ignored .local directory. The browser suite checks public and role pages at 390, 820, 1024 and 1440 px across different roles. It tests login persistence, page errors, failed responses, viewport overflow, a live two-session update and the coach dialog.

Backend tests cover transaction racing with two authenticated clients, resource conflicts, booked credits, policy boundaries, recovery, authorization, document handling, simulated signed webhooks, accounting, alerts, conversion, quiz and local advice. The API tests use real MySQL, including commit and rollback semantics. The role test samples navigation across roles. It cannot prove every action in every browser. Still needed are assistive-technology review, full external provider sandbox journeys, load and failover tests, security review and an actual instructor review of the practice content.

