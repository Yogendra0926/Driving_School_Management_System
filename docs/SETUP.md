# Installation

Use Python 3.11, Node 24, npm and MySQL 8.0 with InnoDB. All development URLs use localhost. Do not mix localhost and 127.0.0.1 in browser tabs because cookies are host-specific. The backend reads the root .env with python-dotenv. Run configuration only once.

## Windows with the installed MySQL binaries

From the project root start three PowerShell terminals. The portable script uses a dedicated workspace data directory and port 3368. It needs MySQL Server 8.0 installed at the standard Program Files path. It does not change your existing Windows MySQL service.

Terminal one starts MySQL and creates a portable .env on first run.

```powershell
.\local-mysql.ps1
```

After the server reports ready, terminal two installs dependencies, migrates, seeds and starts the API.

```powershell
.\run.ps1
```

After npm finishes in terminal two, run the UI in terminal three.

```powershell
Set-Location frontend
npm.cmd run dev
```

Open http://localhost:3000 for the Next.js development server. It forwards /api requests to FastAPI on port 8000. Docker Compose keeps its external UI port 5173.

The individual API commands, if you prefer to run them separately, are below.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
Set-Location backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe seed.py
..\.venv\Scripts\python.exe -m uvicorn main:app --port 8000
```

Use `npm.cmd ci` in frontend before the first manual UI start. Stop processes with Ctrl+C. If the PowerShell script policy prevents running local scripts, use the individual commands with a separately provisioned MySQL database. Protect .local including generated initialization SQL and private MySQL files.

## Linux with an existing local MySQL 8 server

For a new development database only, using a local administrator with socket authentication, run the following from the project root. Use a different dedicated host or database instance if these names already exist.

```bash
python3.11 configure.py
chmod 600 .env
pw=$(sed -n 's/^MYSQL_PASSWORD=//p' .env)
sudo mysql <<SQL
CREATE DATABASE drivora_demo CHARACTER SET utf8mb4;
CREATE DATABASE drivora_test CHARACTER SET utf8mb4;
CREATE USER 'drivora'@'localhost' IDENTIFIED BY '$pw';
GRANT ALL ON drivora_demo.* TO 'drivora'@'localhost';
GRANT ALL ON drivora_test.* TO 'drivora'@'localhost';
SQL
unset pw
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.lock
cd backend
python -m alembic upgrade head
python seed.py
python -m uvicorn main:app --port 8000
```

In another terminal from the root run `cd frontend && npm ci && npm run dev`. If your server uses a different authentication method, run the same SQL with an authorized administrator. In the database URL, percent-encode special characters in passwords.

## Configuration

| Variable | Purpose |
|---|---|
| DATABASE_URL | mysql+pymysql URL. Compose overrides only the API container URL to use mysql on the internal network. |
| MYSQL_PASSWORD | Generated hex password for local demo provisioning. Changing it does not change credentials in an existing volume. |
| JWT_SECRET_KEY | Random secret of at least 32 characters. Rotation invalidates access tokens. |
| APP_ENV, DEMO_MODE, DEMO_PASSWORD | development or demo plus true enables seed and owner-only restore. All synthetic users share this generated password. |
| FRONTEND_URL, BACKEND_URL | Exact browser origins including port. Used by origin checks. |
| ACCESS_TOKEN_EXPIRE_MINUTES | Defaults to 30. Refresh cookies rotate and expire after seven days of inactivity. |
| GEMINI_API_KEY, GEMINI_MODEL | Optional server credentials and a model available to your account with structured output, tools and multimodal support. Restart after setting them. |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET | Test keys only. Configure payment.captured to POST /api/webhook on an authorized HTTPS host. |
| BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME | Brevo transactional API key, verified sender email and display name for registration and reset codes. |
| SMTP_HOST, SMTP_PORT, SMTP_USER, EMAIL_API_KEY, EMAIL_FROM | Optional SSL SMTP service, password and approved sender. Used for inbox notifications outside demo mode. |

Use /api/health and /api/school to confirm the API. If the page is blank after replacing a prior build, unregister the service worker in the browser and reload. The development server does not register one.



## Brevo email verification

Keep the Brevo settings on the backend. Set the three variables in the server environment or in the ignored file `.local/brevo.env` at the project root. On this machine, the private file takes priority over values in the root `.env`. Process environment variables take priority over both files. Use a verified sender in the same Brevo account. Restart the API after changing the settings.

```dotenv
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=Drivora
```

Never put live credentials into tracked files or frontend variables. If the database already contains real accounts, keep DEMO_MODE disabled and use the existing database URL. The Windows startup script upgrades the database to revision 005, which adds the email_otps table. Do not reinitialize the database. For an existing installation, restart the API with `.\run.ps1` and run `npm.cmd run dev` inside `frontend`.

Check a registration with an inbox you control, then sign out and test Forgot password. Check Brevo's transactional logs for delivery failures. Inactive or unknown addresses do not receive reset messages. Failed email delivery leaves no usable code.
