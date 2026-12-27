# Drivora
**From First Enquiry to Final Licence.**

FirstGear Driving School, Pune · A single-school management application for a hackathon demonstration. All seeded identities, payments, driving records and instructor profiles are synthetic.

## Start locally

For registration and password reset, [configure Brevo](docs/SETUP.md#brevo-email-verification). The local Next.js UI runs on port 3000 and Docker exposes port 5173.

For an existing installation, keep your .env and data directory. Run the usual startup scripts to migrate to revision 005. Read [Student workflows](docs/STUDENT.md) for self-enrollment, purchase confirmation, scheduling and password recovery.

Use Python 3.11 and Docker Compose v2.24 or newer. From the repository root, generate credentials once on a fresh checkout.

```powershell
py -3.11 configure.py
docker compose up --build
```

On Linux use `python3.11 configure.py`. Skip configuration when a local `.env` already exists. Open [Drivora](http://localhost:5173) and [Swagger](http://localhost:8000/docs). The two local ports must be free. The supplied Windows environment can also run without Docker using [these instructions](docs/SETUP.md).

Sign in with **owner@drivora.test** and the generated `DEMO_PASSWORD` in the root `.env`. Keep that file private. The [demo guide](docs/DEMO.md) lists the other roles and the five-minute walkthrough.

## What's inside

- **frontend** contains Next.js, React, JavaScript, Tailwind, a local Radix/CVA button using the shadcn pattern, FullCalendar, Recharts, Leaflet, React Query and Playwright.
- **backend** contains FastAPI, SQLAlchemy Core, MySQL migrations, Argon2 and JWT sessions, OR-Tools scheduling, scheduled reminders, WebSockets, Gemini and Razorpay adapters, ReportLab and Pytest.
- **docs** contains [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [API](docs/API.md), [tests](docs/TESTING.md), [requirements and gaps](docs/REQUIREMENTS_MATRIX.md) and [deployment](docs/DEPLOYMENT.md).
- [Implementation status](IMPLEMENTATION_STATUS.md) records what has been exercised and what remains.

The school can operate without third-party credentials. The coach identifies its local fallback. RTO records are simulated. Owner analytics use a simplified school accounting model. Validate policies, financial handling, question content and privacy controls before working with real learners.

