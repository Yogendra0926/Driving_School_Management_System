<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:1d4ed8,100:06b6d4&height=180&section=header&text=Drivora&fontSize=58&fontColor=ffffff&animation=fadeIn&fontAlignY=38" alt="Drivora" width="100%" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=22&duration=3200&pause=850&color=1D4ED8&center=true&vCenter=true&width=900&lines=From+first+enquiry+to+final+licence;Smarter+scheduling+for+busy+driving+schools;Secure+RTO%2C+fleet%2C+finance+and+progress+workflows;Gemini-powered+answers+with+retrieval+and+citations" alt="Animated Drivora project description" />
</p>

<p align="center">
  <a href="https://github.com/Yogendra0926/Driving_School_Management_System"><img src="https://img.shields.io/badge/project-Drivora-1d4ed8?style=for-the-badge" alt="Drivora project" /></a>
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.11" />
  <img src="https://img.shields.io/badge/FastAPI-API-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL 8" />
  <img src="https://img.shields.io/badge/React-TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=111827" alt="React and TypeScript" />
</p>

# Drivora

Drivora is a driving school management platform for FirstGear Driving School in Pune. It connects enquiries, learner admissions, lesson scheduling, instructor operations, vehicle records, simulated RTO tracking, payments, progress assessments and owner analytics in one role-aware application.

The platform is designed for a school that is growing beyond WhatsApp messages and a whiteboard timetable. It keeps the learner journey visible from the first enquiry through licence preparation and follow-up training.

> **Repository status**
>
> This repository is being assembled in stages. The frontend source is present, while the backend source and database assets are being restored separately. The documentation below describes the complete Drivora architecture and the commands to use once the full source is present.

## Product tour

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&size=18&duration=2600&pause=700&color=06B6D4&center=true&vCenter=true&width=850&lines=Enquiry+%E2%86%92+Trial+%E2%86%92+Enrollment;Availability+%E2%86%92+Booking+%E2%86%92+Lesson+assessment;Documents+%E2%86%92+Learner+licence+%E2%86%92+RTO+test;Payment+ledger+%E2%86%92+Payroll+%E2%86%92+Owner+insights" alt="Animated learner journey" />
</p>

## What Drivora handles

| Area | Included workflow |
| --- | --- |
| Enquiries | Phone, walk-in, WhatsApp, website and referral enquiries with notes, follow-ups, pickup and vehicle preferences |
| Admissions | Trial-to-learner conversion, course purchase, document collection, mobile signature and learner history |
| Scheduling | Instructor shifts, vehicle compatibility, female instructor preference, pickup details, rescheduling, waitlists and conflict prevention |
| Progress | Lesson ratings, feedback, mistakes, next steps, instructor handover, mock tests and readiness indicators |
| Licences | Document stages, learner licence issue and expiry tracking, simulated RTO bookings, test results and reminders |
| Fleet | Cars, scooters and simulators with insurance, service, pollution, fuel, maintenance, outages and fine investigation |
| Finance | Course fees, instalments, extras, government fees, GST, refunds, discounts, invoices, payroll and reports |
| AI assistant | Gemini answers grounded in approved RTO sources, school policies and authorised live learner data |
| Notifications | In-app notices, scheduled reminders, WebSocket invalidation and optional email delivery |

## Core courses

The default catalogue supports the four FirstGear packages below. Prices and credits are configurable by the owner.

| Course | Default price | Included training |
| --- | ---: | --- |
| Two-Wheeler | INR 3,500 | Ten 30-minute scooter lessons and road-signs theory |
| Car Learner | INR 7,500 | Twenty 45-minute car lessons, theory, home pickup and four simulator sessions |
| Car + Licence | INR 10,500 | Car Learner training plus licence paperwork, test booking and school test-day car |
| Refresher | INR 700 per lesson | One 60-minute lesson for an existing licence holder |

## Roles and access

| Role | Main responsibilities |
| --- | --- |
| Student | Enquire, register, purchase a course, book lessons, view progress, practise quizzes and follow licence status |
| Parent | View the progress of linked learners and receive permitted updates |
| Instructor | View assigned learners, manage an agenda, record assessments, complete lessons and report incidents |
| Office | Manage enquiries, admissions, documents, schedules, fleet records, payments and licence paperwork |
| Owner | Manage users, courses, settings, reports, payroll, analytics, sources and operational controls |

Every authenticated response is filtered by the current role. A parent can see linked learners only. An instructor can see the learners connected to their teaching work. Owner and office views contain operational data required for their duties.

## Architecture

~~~mermaid
flowchart LR
    U[Students, parents, instructors, office and owner] --> UI[React and TypeScript UI]
    UI <-->|HTTP, cookies and WebSocket| API[FastAPI modular API]
    API --> AUTH[Role checks and rotating sessions]
    API --> CMD[Transactional commands]
    CMD --> DB[(MySQL 8 InnoDB)]
    CMD --> PLAN[Availability and CP-SAT planner]
    CMD --> LEDGER[Decimal ledger and invoices]
    API --> REM[Scheduled reminders]
    API --> GEM[Gemini adapter]
    GEM --> RAG[Approved knowledge retrieval]
    API --> FILES[Private document storage]
    API --> PAY[Payment gateway adapter]
~~~

The application is a modular monolith. Database operations, authentication, commands, scheduling, finance, licence tracking, fleet operations and AI adapters live in separate backend modules. Writes run through a consistent transaction and locking policy. The browser receives role-filtered data and refreshes after committed changes.

## Learner journey

~~~mermaid
flowchart TD
    A[Enquiry] --> B{Optional trial}
    B --> C[Reuse learner details]
    A --> D[Admission]
    C --> D
    D --> E[Course credits and invoice]
    E --> F[Book lesson]
    F --> G[Instructor assessment]
    G --> H[Progress and mock tests]
    H --> I[Licence documents]
    I --> J[Simulated RTO test booking]
    J --> K{Result}
    K -->|Passed| L[Review and next course]
    K -->|Failed| M[Extra lessons and reattempt]
~~~

## Scheduling rules

Drivora checks the learner, instructor, vehicle or simulator, course duration, school hours, instructor shift, leave, skill compatibility, pickup information and existing reservations before creating a booking.

- School hours default to 06:00–20:00 IST.
- Car, scooter, theory and simulator durations come from the selected course.
- The same learner, instructor or vehicle cannot overlap.
- A late cancellation can consume a credit according to the owner setting.
- The configured extra-lesson price is kept in settings.
- Unavailable assignments return a reason and possible alternatives.
- Vehicle or instructor incidents notify affected users and can create reassignment work for staff.

## Gemini RAG assistant

The assistant provides an “Ask Drivora” experience for school and licence questions.

### Retrieval sources

1. Approved Parivahan, Sarathi, MoRTH and state transport material for RTO guidance.
2. Current school courses, prices, policies, instructors, schedules and settings.
3. Authorised read-only lookups for the signed-in learner’s next class, remaining credits and balance.

The retrieval layer stores source metadata, jurisdiction, freshness, URLs, chunks and embeddings. Gemini receives only the selected passages and the minimum authorised account information required for the question. Answers show citations, identify uncertainty and link the user to the relevant school page or official service.

The assistant must never generate arbitrary SQL, modify bookings, charge a card, expose another account’s data or present a simulated school record as government access. When Gemini is unavailable, supported local facts and verified extracts remain available with a clear fallback label.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Query, Zustand, React Router, Recharts, Leaflet and Playwright |
| Backend | Python 3.11, FastAPI, Uvicorn, SQLAlchemy Core and Pydantic |
| Database | MySQL 8 with InnoDB and Alembic migrations |
| Scheduling | OR-Tools CP-SAT with transactional conflict checks |
| Authentication | Argon2 password hashing, JWT sessions and HttpOnly cookies |
| AI | Google Gemini through the Google Gen AI SDK, retrieval metadata and local embeddings |
| Documents | Multipart uploads, private downloads, OCR preview and ReportLab invoices |
| Payments | Cash, UPI, card records and an optional Razorpay test adapter |
| Quality | Pytest, Ruff, TypeScript, ESLint, Playwright and GitHub Actions |

## Repository layout

~~~text
.
├── backend/             FastAPI API, database modules, migrations and tests
├── frontend/            React and TypeScript web application
├── docs/                Architecture, API, setup, testing and deployment guides
├── .github/workflows/   Continuous integration workflow
├── configure.py         Local environment configuration helper
├── docker-compose.yml   MySQL, API and frontend development services
├── local-mysql.ps1      Portable Windows MySQL development server
├── run.ps1              Windows API setup and startup script
└── requirements.txt     Root development dependency entry point
~~~

## Run locally

### Requirements

- Python 3.11
- Node.js 20 or newer
- npm
- MySQL 8.0 with InnoDB
- Docker Desktop and Docker Compose v2 for the container workflow
- A Gemini API key only when live Gemini responses are required

### Docker Compose

From the repository root:

~~~powershell
py -3.11 configure.py
docker compose up --build
~~~

Open the application at [http://localhost:5173](http://localhost:5173). Open the API documentation at [http://localhost:8000/docs](http://localhost:8000/docs).

### Windows with local MySQL

Start the portable development database:

~~~powershell
.\local-mysql.ps1
~~~

In a second PowerShell terminal:

~~~powershell
.\run.ps1
~~~

If you prefer separate commands:

~~~powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.lock
Set-Location backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe seed.py
..\.venv\Scripts\python.exe -m uvicorn main:app --port 8000
~~~

In a third terminal, start the frontend:

~~~powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host localhost --strictPort
~~~

Use the same host name in the browser for the UI and API. Cookies are host-specific, so avoid mixing localhost and 127.0.0.1 during one session.

### Linux

~~~bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.lock
python configure.py
cd backend
python -m alembic upgrade head
python seed.py
python -m uvicorn main:app --port 8000
~~~

In another terminal:

~~~bash
cd frontend
npm ci
npm run dev -- --host localhost --strictPort
~~~

## Environment configuration

Keep the root .env private. Use .env.example as the template.

| Variable | Purpose |
| --- | --- |
| DATABASE_URL | MySQL connection URL |
| MYSQL_PASSWORD | Local MySQL application password |
| JWT_SECRET_KEY | Session signing secret |
| APP_ENV | Development or production environment |
| DEMO_MODE | Enables synthetic demo-only restore and seed controls |
| DEMO_PASSWORD | Password for synthetic demo accounts |
| FRONTEND_URL | Approved frontend origin |
| BACKEND_URL | API origin used by local tooling |
| GEMINI_API_KEY | Server-side Gemini credential |
| GEMINI_MODEL | Gemini model name |
| RAZORPAY_KEY_ID | Optional Razorpay test key |
| RAZORPAY_KEY_SECRET | Optional Razorpay test secret |
| SMTP_HOST and SMTP_PORT | Optional email delivery service |
| EMAIL_API_KEY and EMAIL_FROM | Optional email credentials and sender |

Never place API keys, database passwords, learner documents or private tokens in source control.

## Database and migrations

Run migrations from the backend directory:

~~~powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
~~~

The migration history covers users, courses, enrolments, lessons, vehicles, documents, licences, finance, notifications, purchases, recovery codes and assistant history. Use a dedicated disposable database for tests. Never run demo reset commands against a production database.

## HTTP and WebSocket API

The API is served under /api.

| Endpoint | Purpose |
| --- | --- |
| GET /api/health | Service and database readiness |
| GET /api/school | Public school catalogue |
| POST /api/register | Student registration |
| POST /api/login | Session creation |
| POST /api/forgot-password | Password recovery request |
| POST /api/reset-password | Single-use password reset |
| GET /api/state | Authorised workspace snapshot |
| POST /api/action/{action} | Transactional scheduling, finance and operations commands |
| POST /api/files/{student}/{kind} | Private document upload |
| GET /api/coach/{student} | Learner progress advice |
| GET /api/metrics | Owner analytics and exports |
| WS /api/ws | Authenticated committed-change invalidation |

See the generated OpenAPI page at /docs for request bodies, response formats and status codes.

## Testing and quality

Use a separate test database:

~~~powershell
Set-Location backend
..\.venv\Scripts\python.exe -m pytest -q
..\.venv\Scripts\ruff.exe check .
Set-Location ..\frontend
npm.cmd run lint
npm.cmd run build
npm.cmd test -- --workers=1
~~~

Tests should use synthetic identities and isolated data. The suite covers authentication, permissions, scheduling conflicts, credit accounting, vehicle incidents, licence dates, payments, recovery, assessments, notifications and browser journeys.

## Security principles

- Hash passwords with Argon2.
- Keep access and refresh tokens in HttpOnly cookies.
- Apply role and relationship checks on every protected read and write.
- Enforce origin checks for browser mutations.
- Keep uploaded documents private and permission-scoped.
- Use decimal values for money.
- Treat model prompts, retrieved documents and user messages as untrusted data.
- Do not allow the model to execute arbitrary SQL or mutate operational records.
- Log operational events without copying full private conversations or identity documents.
- Use test payment credentials only in development.

## Project roadmap

- Complete the staged frontend and backend source upload.
- Add broader official RTO source refresh automation.
- Add accessibility and cross-browser acceptance testing.
- Add external provider sandbox verification for email, Gemini and payments.
- Add a multi-worker event outbox when operational scale requires it.
- Add encrypted object storage for larger document uploads.

## Contributing

1. Create a focused branch.
2. Keep secrets and generated files out of commits.
3. Add or update an isolated test for behavior changes.
4. Run backend checks and the relevant frontend checks.
5. Describe database migrations and manual setup in the pull request.
6. Keep learner, parent, instructor, office and owner permissions explicit.

## License

Add the project license before publishing the application for external use.
