# BlanketRun_PSC (BlanketRun)

**Smart Winter Donation & Delivery Network**

Smart winter donation, inventory and volunteer-delivery coordination platform, built for the **AWS Winter Hacks - Bharat Builds Tour** hackathon.
NGO admins, donation-centre managers, shelter managers and volunteers share one platform: stock is registered, shelter requests are matched
with a transparent scoring algorithm, volunteers claim pickups with **atomic, double-claim-safe reservations**, and deliveries are tracked end to end.

## Status of this package (Phases 1-4 of 12)

| Part | State |
|---|---|
| Backend: business logic, matching engine, concurrency-safe reservations, idempotency, audit log, expiry | **Done and tested** |
| Backend: Cognito JWT authentication, role-based access, 49-endpoint REST API, Lambda handler, local API server | **Done and tested** |
| Local demo database + seed data (3 centres, 5 shelters, 10 volunteers, 36 donations, 10 requests, 10 deliveries) | **Done** |
| Documentation: architecture, API, database schema, testing | **Done** (see `docs/`) |
| Frontend (React + TypeScript + Vite + Tailwind) | **Not started** - `frontend/` is an empty placeholder (Phase 5) |
| Infrastructure as code (AWS SAM template), `AWS_DEPLOYMENT.md` | **Not started** - `infra/` is an empty placeholder (Phase 10) |
| Notifications, S3 image uploads, impact reports | Not started (Phases 7 and 10) |

**Nothing has been deployed to AWS, and no AWS account or credentials are needed to run anything in this package.**
Verified results: **344 automated tests passed, 97% coverage** (`docs/test-results/SUMMARY.md`).
The DynamoDB code is tested against the `moto` mock, not against real AWS.

---

## Windows setup (Windows 10 / 11, PowerShell)

### 1. Install the prerequisites (once)
1. **Python 3.12** (3.10 or newer is required; 3.12 is what was tested): https://www.python.org/downloads/windows/
   During installation tick **"Add python.exe to PATH"**. Check in PowerShell:
   ```powershell
   py -3.12 --version
   ```
   It should print `Python 3.12.x`. (If `py` is not found, reopen PowerShell, or use `python --version`.)
2. *(Optional)* **Git for Windows**: https://git-scm.com/download/win - only needed if you want version control.
3. Node.js is **not needed yet** (it is required from Phase 5).

### 2. Unpack
Extract the ZIP to a **short path** (long Windows paths can break installs), for example `C:\dev\`. Right-click the ZIP -> *Extract All...*
You should end up with `C:\dev\blanketrun\` containing `backend`, `docs`, `README.md`, ...

### 3. Create a virtual environment and install dependencies
```powershell
cd C:\dev\blanketrun\backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements-dev.txt
```
Your prompt now starts with `(.venv)`.

*If PowerShell says "running scripts is disabled on this system"*, run this once, then activate again:
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```
*Or use Command Prompt instead of PowerShell:* `.venv\Scripts\activate.bat`

### 4. Run the tests (about one minute)
```powershell
python -m pytest
```
Expected last line: `344 passed`. With coverage:
```powershell
python -m pytest --cov=src --cov-report=term-missing
```

### 5. Start the local API with demo data
Still in `C:\dev\blanketrun\backend` with the environment active:
```powershell
python scripts\run_local_api.py --seed
```
Expected output: `BlanketRun API on http://127.0.0.1:3001  [DEMO AUTH (development only)]  store=memory`.
`--seed` fills an empty database with fictional demo data; it is saved in `backend\.local-db.json`
(delete that file to start fresh). Stop the server with **Ctrl+C**. Use `--port 3002` if port 3001 is busy.

### 6. Try the API (open a **second** PowerShell window)
```powershell
$base = "http://127.0.0.1:3001"
Invoke-RestMethod "$base/health"

# Log in as a seeded demo volunteer (development-only demo login)
$login = Invoke-RestMethod -Method Post -Uri "$base/auth/demo-login" -ContentType "application/json" -Body '{"user_id":"u_vol0"}'
$h = @{ Authorization = "Bearer $($login.access_token)" }

# See the best pickup opportunities, each with its score breakdown
$opp = Invoke-RestMethod "$base/opportunities?limit=1" -Headers $h
$opp.items[0] | Select-Object score, suggested_qty, distance_km
$opp.items[0].factors | Format-Table name, raw, weight, points

# Claim it (atomic reservation; the Idempotency-Key makes retries safe)
$body = @{ donation_id = $opp.items[0].donation_id; request_id = $opp.items[0].request_id; qty = $opp.items[0].suggested_qty } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/reservations" -Headers ($h + @{ "Idempotency-Key" = "my-first-claim-0001" }) -ContentType "application/json" -Body $body
```
Seeded demo users (all fictional): `u_admin`, `u_centre0`-`u_centre2`, `u_shelter0`-`u_shelter4`, `u_vol0`-`u_vol9`.
List them with `Invoke-RestMethod "$base/auth/demo-users"`. Admin analytics: log in as `u_admin`, then
`Invoke-RestMethod "$base/admin/analytics?source=seed" -Headers $h`.

### Troubleshooting
| Problem | Fix |
|---|---|
| `py` / `python` not recognised | Reinstall Python with "Add to PATH" ticked, then open a new PowerShell |
| `Activate.ps1 cannot be loaded` | Run the `Set-ExecutionPolicy` command above, or use `activate.bat` in Command Prompt |
| `ModuleNotFoundError: jwt` | You skipped step 3 or the environment is not active - run `pip install -r requirements-dev.txt` |
| `ModuleNotFoundError: src` | Run commands from the `backend` folder |
| Port already in use | `python scripts\run_local_api.py --seed --port 3002` |
| Windows Firewall prompt | Click Cancel/Block - the server only listens on 127.0.0.1 (your own computer) |
| `pip install` SSL/proxy errors | Check your network/proxy; `pip` needs access to pypi.org |
| Want a clean database | Stop the server, delete `backend\.local-db.json`, start again with `--seed` |

> These instructions were written from the commands verified on a clean Linux install of this exact package (see the transfer notes in `docs/test-results/`).
> They were **not executed on a Windows machine**; the commands are standard `py`/`venv`/`pip`/PowerShell, but if anything differs on your machine, tell me the exact error.

---

## Configuration
Copy `.env.example` for reference only - the local scripts work without any `.env` file (they default to development + demo auth + in-memory store).
Settings are plain environment variables (PowerShell: `$env:NAME = "value"`). Key ones: `APP_ENV`, `DEMO_MODE`, `STORE_BACKEND` (`memory` | `dynamodb`),
`COGNITO_USER_POOL_ID`, `COGNITO_APP_CLIENT_ID`, `CORS_ALLOWED_ORIGINS`. **The app refuses to start with `APP_ENV=production` and `DEMO_MODE=true`.**
No secrets are stored anywhere in this project; do not commit a real `.env`.

## Project layout
```
backend/
  src/
    models/         enums + record dataclasses
    repositories/   Store interface; MemoryStore (local) and DynamoStore (AWS); table schema
    services/       all business logic (no AWS imports): inventory, requests, matching, reservations, deliveries, analytics ...
    auth/           JWT verification (Cognito + dev demo), Cognito wrapper, role names
    api/            HTTP dispatcher, routes, validation framework
    handlers/api.py AWS Lambda entry point
    local_server.py local development server
    seed.py         fictional demo data
  scripts/          seed_local.py, run_local_api.py
  tests/            unit/, integration/, api/   (344 tests)
docs/               ARCHITECTURE.md, API_DOCUMENTATION.md, DATABASE_SCHEMA.md, TESTING.md, test-results/
frontend/           placeholder (Phase 5)      infra/  placeholder (Phase 10)      scripts/  placeholder
```
Start reading at `docs/ARCHITECTURE.md`, then `docs/API_DOCUMENTATION.md`.

## Key design points
- **No overselling:** a claim is one all-or-nothing transaction (donation stock, request need, reservation, delivery, idempotency marker, audit log) with
  conditions evaluated by the database. Verified with 10 simultaneous claims for the same 10 blankets: exactly one succeeds.
- **Matching is deterministic, not AI:** `100 x (0.40 urgency + 0.25 distance + 0.25 availability + 0.10 request age)`, each factor normalised,
  with a plain-language explanation per factor; distance uses the Haversine formula.
- **Roles come from the database, never from the client or token;** records you may not see return 404; request bodies are allow-listed.

## AI development tools used
This project was designed and implemented with **Claude (Anthropic)** acting as software architect, backend engineer and test author, under the
direction of the project owner. No other AI development tools have been used so far.

## Git
The ZIP contains no `.git` folder. The accompanying `blanketrun.bundle` file contains the full commit history:
`git clone blanketrun.bundle blanketrun-repo`.
