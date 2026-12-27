<p align="center">
  <img src="docs/assets/banner.svg" width="100%" alt="Drivora — Driving School Management System"/>
<<<<<<< Updated upstream
</p><h1 align="center">Drivora</h1>
<p align="center"><strong>From the first enquiry to the driving test, keep every lesson on track.</strong></p>
<p align="center">
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&amp;logoColor=white" alt="Next.js 16"/></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/FastAPI-Python_3.11-087F79?logo=fastapi&amp;logoColor=white" alt="FastAPI on Python 3.11"/></a>
  <a href="#database"><img src="https://img.shields.io/badge/MySQL-8-2459D3?logo=mysql&amp;logoColor=white" alt="MySQL 8"/></a>
  <a href="https://github.com/Yogendra0926/Driving_School_Management_System/actions/workflows/ci.yml"><img src="https://github.com/Yogendra0926/Driving_School_Management_System/actions/workflows/ci.yml/badge.svg?branch=main" alt="Drivora continuous integration"/></a>
  <a href="https://github.com/Yogendra0926/Driving_School_Management_System/stargazers"><img src="https://img.shields.io/github/stars/Yogendra0926/Driving_School_Management_System?style=flat&amp;color=6748cf" alt="Repository stars"/></a>
</p>
<p align="center">
  <a href="#overview">Overview</a> · <a href="#screenshots">Screenshots</a> · <a href="#features">Features</a> · <a href="#scheduling">Scheduling</a> · <a href="#team">Team</a><br/>
  <a href="#installation">Installation</a> · <a href="#architecture">Architecture</a> · <a href="#tech-stack">Tech stack</a> · <a href="#api">API</a> · <a href="#testing">Testing</a>
</p>Overview
A learner is waiting for a 6:15 AM pickup. Car 7 won’t start. Which lessons are affected, and can another vehicle cover them without changing anyone’s timetable?

Drivora gives a driving school one place to answer those questions. Staff record the outage, the scheduler looks for a suitable replacement at the original time, and affected learners and instructors get an update. If no replacement fits, staff see the booking flagged for review.

The hackathon demo follows FirstGear Driving School in Pune. It uses synthetic accounts, driving records and payments. Regional Transport Office (RTO) tracking is a school simulation. Drivora cannot issue a government licence.

[Try the five-minute walkthrough](docs/DEMO.md) · [Explore the learner journey](docs/STUDENT.md) · [Check implementation limits](docs/REQUIREMENTS_MATRIX.md)
Screenshots
Explore courses and book a trial	Review the day as a school owner
[!\[Drivora landing page\]\(docs/assets/screenshots/landing1440.png)](docs/assets/screenshots/landing1440.png)	[!\[Owner dashboard showing lessons, revenue and upcoming pickups\]\(docs/assets/screenshots/owner.png)](docs/assets/screenshots/owner.png)
<details>
<summary><strong>Mobile views · Student and instructor</strong></summary>Student · Credits and balance	Instructor · Schedule and assessment
"<img src=""docs/assets/screenshots/student1.png"" width=""260"" alt=""Student dashboard with remaining lessons""/>"	"<img src=""docs/assets/screenshots/coach1.png"" width=""260"" alt=""Instructor dashboard with assigned lessons""/>"
</details>These images show a previous demo build. Navigation labels may differ from the current version. [Screenshot checklist](docs/assets/screenshots/CHECKLIST.md)
Features
Everyday challenge	Drivora feature	What changes
Enquiries get lost in chat	Admissions · Track follow-ups, trial lessons and conversion.	Staff reuse the learner’s details at enrollment.
Two people want the same car	Timetable · Match instructors and vehicles to a time window.	The backend rechecks availability when booking.
An instructor changes mid-course	Training · Save attendance, feedback, skill ratings and handovers.	The next instructor can see what needs practice.
A learner misses a test deadline	Licence desk · Track documents, waiting periods, expiry and retests.	Staff can see the next step and receive reminders.
Students need test preparation	Practice · Offer quizzes with scores and explanations.	Learners can review mistakes before the test.
A car needs service	Fleet · Track maintenance, insurance, fuel costs, fines and breakdowns.	Staff can trace a fine to a booking or arrange cover.
Fees arrive in instalments	Finance · Record receipts, taxes, government fees and instructor pay.	Staff can explain the outstanding balance on a statement.
The owner needs a monthly review	Analytics · Compare collections, utilisation, first passes and conversion.	Share a CSV or PDF instead of rebuilding a spreadsheet.
Schedule changes go unnoticed	Notifications · Send inbox updates and scheduled reminders.	Signed-in users can refresh affected views.
Learners ask recurring questions	School assistant · Retrieve relevant passages from the school brief.	Users can see the basis for a course or policy answer.
Different people need different access	Accounts · Verify email, manage sessions and scope records by role.	A parent sees linked learners and an instructor sees assigned work.
Staff need to trace a change	Administration · Manage shifts, school policy and activity history.	A team can review who performed a recorded action.
Scheduling
Select a date, lesson type and time in India Standard Time. The booking wizard filters the instructor and vehicle lists to available options. Choose a resource or let the planner assign one. Availability is a snapshot, so selecting a time does not reserve it.
=======
</p>

<h1 align="center">Drivora</h1>
<p align="center"><strong>From the first enquiry to the driving test, keep every lesson on track.</strong></p>
<p align="center">
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&amp;logoColor=white" alt="Next.js 16"/></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/FastAPI-Python_3.11-087F79?logo=fastapi&amp;logoColor=white" alt="FastAPI on Python 3.11"/></a>
  <a href="#database"><img src="https://img.shields.io/badge/MySQL-8-2459D3?logo=mysql&amp;logoColor=white" alt="MySQL 8"/></a>
  <a href="https://github.com/Yogendra0926/Driving_School_Management_System/actions/workflows/ci.yml"><img src="https://github.com/Yogendra0926/Driving_School_Management_System/actions/workflows/ci.yml/badge.svg?branch=main" alt="Drivora continuous integration"/></a>
  <a href="https://github.com/Yogendra0926/Driving_School_Management_System/stargazers"><img src="https://img.shields.io/github/stars/Yogendra0926/Driving_School_Management_System?style=flat&amp;color=6748cf" alt="Repository stars"/></a>
</p>
<p align="center">
  <a href="#overview">Overview</a> · <a href="#screenshots">Screenshots</a> · <a href="#features">Features</a> · <a href="#scheduling">Scheduling</a> · <a href="#team">Team</a><br/>
  <a href="#installation">Installation</a> · <a href="#architecture">Architecture</a> · <a href="#tech-stack">Tech stack</a> · <a href="#api">API</a> · <a href="#testing">Testing</a>
</p>

## Overview

A learner is waiting for a 6:15 AM pickup. **Car 7 won’t start.** Which lessons are affected, and can another vehicle cover them without changing anyone’s timetable?

Drivora gives a driving school one place to answer those questions. Staff record the outage, the scheduler looks for a suitable replacement at the original time, and affected learners and instructors get an update. If no replacement fits, staff see the booking flagged for review.

The hackathon demo follows **FirstGear Driving School in Pune**. It uses synthetic accounts, driving records and payments. Regional Transport Office (RTO) tracking is a school simulation. Drivora cannot issue a government licence.

**[Try the five-minute walkthrough](docs/DEMO.md)** · [Explore the learner journey](docs/STUDENT.md) · [Check implementation limits](docs/REQUIREMENTS_MATRIX.md)

## Screenshots

| Explore courses and book a trial | Review the day as a school owner |
| :---: | :---: |
| [![Drivora landing page](docs/assets/screenshots/landing1440.png)](docs/assets/screenshots/landing1440.png) | [![Owner dashboard showing lessons, revenue and upcoming pickups](docs/assets/screenshots/owner.png)](docs/assets/screenshots/owner.png) |

<details>
<summary><strong>Mobile views · Student and instructor</strong></summary>

| Student · Credits and balance | Instructor · Schedule and assessment |
| :---: | :---: |
| <img src="docs/assets/screenshots/student1.png" width="260" alt="Student dashboard with remaining lessons"/> | <img src="docs/assets/screenshots/coach1.png" width="260" alt="Instructor dashboard with assigned lessons"/> |

</details>

These images show a previous demo build. Navigation labels may differ from the current version. [Screenshot checklist](docs/assets/screenshots/CHECKLIST.md)

## Features

| Everyday challenge | Drivora feature | What changes |
| --- | --- | --- |
| Enquiries get lost in chat | **Admissions** · Track follow-ups, trial lessons and conversion. | Staff reuse the learner’s details at enrollment. |
| Two people want the same car | **Timetable** · Match instructors and vehicles to a time window. | The backend rechecks availability when booking. |
| An instructor changes mid-course | **Training** · Save attendance, feedback, skill ratings and handovers. | The next instructor can see what needs practice. |
| A learner misses a test deadline | **Licence desk** · Track documents, waiting periods, expiry and retests. | Staff can see the next step and receive reminders. |
| Students need test preparation | **Practice** · Offer quizzes with scores and explanations. | Learners can review mistakes before the test. |
| A car needs service | **Fleet** · Track maintenance, insurance, fuel costs, fines and breakdowns. | Staff can trace a fine to a booking or arrange cover. |
| Fees arrive in instalments | **Finance** · Record receipts, taxes, government fees and instructor pay. | Staff can explain the outstanding balance on a statement. |
| The owner needs a monthly review | **Analytics** · Compare collections, utilisation, first passes and conversion. | Share a CSV or PDF instead of rebuilding a spreadsheet. |
| Schedule changes go unnoticed | **Notifications** · Send inbox updates and scheduled reminders. | Signed-in users can refresh affected views. |
| Learners ask recurring questions | **[School assistant](#school-assistant)** · Retrieve relevant passages from the school brief. | Users can see the basis for a course or policy answer. |
| Different people need different access | **[Accounts](#access-and-security)** · Verify email, manage sessions and scope records by role. | A parent sees linked learners and an instructor sees assigned work. |
| Staff need to trace a change | **Administration** · Manage shifts, school policy and activity history. | A team can review who performed a recorded action. |

## Scheduling

Select a date, lesson type and time in **India Standard Time**. The booking wizard filters the instructor and vehicle lists to available options. Choose a resource or let the planner assign one. Availability is a snapshot, so selecting a time does not reserve it.

>>>>>>> Stashed changes
```mermaid
flowchart TD
    A["Select a date and lesson"] --> B["Check shifts, outages and overlaps"]
    B --> C{"Any matching slot?"}
    C -->|No| D["Change time or request waitlist"]
    D --> A
    C -->|Yes| E["Select resources or use auto-assign"]
    E --> F["Submit and lock the school settings row"]
    F --> G{"Credits and slot still valid?"}
    G -->|No| H["Return conflict and any alternatives"]
    H --> A
    G -->|Yes| I["Save booking and applicable credits"]
    I --> J["Commit changes and notify participants"]
    classDef action fill:#163b83,color:#fff,stroke:#77b6ff
    classDef decision fill:#482c87,color:#fff,stroke:#beadff
    class E,I,J action
    class C,G decision
```
<<<<<<< Updated upstream
- Competing requests. Writers using the shared lock serialize their checks. Once one request commits, a conflicting request can receive HTTP 409 with up to four alternatives. Direct database writes bypass this safeguard. A single school-wide lock can also limit throughput.
- Moving a lesson. The planner excludes the original booking from its overlap check. Rescheduling keeps the existing reservation. By default, a learner cancellation less than three hours before a lesson consumes the credit.
- Waitlist and breakdowns. OR-Tools CP-SAT allocates batches of waitlisted requests. Outage recovery tries a same-time substitution. Lessons already in progress require staff review.
[Booking logic](backend/schedule.py) · [Availability API](backend/availability_api.py) · [Transaction design](docs/ARCHITECTURE.md)
Team
Four developers built Drivora. Each contribution below links to a sample commit from that member.
=======

- **Competing requests.** Writers using the shared lock serialize their checks. Once one request commits, a conflicting request can receive HTTP 409 with up to four alternatives. Direct database writes bypass this safeguard. A single school-wide lock can also limit throughput.
- **Moving a lesson.** The planner excludes the original booking from its overlap check. Rescheduling keeps the existing reservation. By default, a learner cancellation less than three hours before a lesson consumes the credit.
- **Waitlist and breakdowns.** OR-Tools CP-SAT allocates batches of waitlisted requests. Outage recovery tries a same-time substitution. Lessons already in progress require staff review.

[Booking logic](backend/schedule.py) · [Availability API](backend/availability_api.py) · [Transaction design](docs/ARCHITECTURE.md)

## Team

Four developers built Drivora. Each contribution below links to a sample commit from that member.

>>>>>>> Stashed changes
<table align="center">
  <tr>
    <td align="center" width="25%">
      <a href="https://github.com/kishan123-hash"><img src="docs/assets/team/kishan.svg" width="76" alt="Kishan Sharma"/></a><br/>
      <strong>Kishan Sharma</strong><br/>
      <a href="https://github.com/Yogendra0926/Driving_School_Management_System/commit/773ea0a">Backend &amp; performance</a><br/><br/>
      <a href="https://github.com/kishan123-hash"><img src="https://img.shields.io/badge/GitHub-17254a?logo=github&amp;logoColor=white" alt="GitHub profile for Kishan Sharma"/></a>
    </td>
    <td align="center" width="25%">
      <a href="https://github.com/Yogendra0926"><img src="docs/assets/team/yogendra.svg" width="76" alt="Yogendra Jain"/></a><br/>
      <strong>Yogendra Jain</strong><br/>
      <a href="https://github.com/Yogendra0926/Driving_School_Management_System/commit/b9d73d3">Project documentation</a><br/><br/>
      <a href="https://github.com/Yogendra0926"><img src="https://img.shields.io/badge/GitHub-17254a?logo=github&amp;logoColor=white" alt="GitHub profile for Yogendra Jain"/></a>
    </td>
    <td align="center" width="25%">
      <a href="https://github.com/shauryapandey336-collab"><img src="docs/assets/team/shaurya.svg" width="76" alt="Shaurya Pandey"/></a><br/>
      <strong>Shaurya Pandey</strong><br/>
      <a href="https://github.com/Yogendra0926/Driving_School_Management_System/commit/d545ea0">Next.js frontend</a><br/><br/>
      <a href="https://github.com/shauryapandey336-collab"><img src="https://img.shields.io/badge/GitHub-17254a?logo=github&amp;logoColor=white" alt="GitHub profile for Shaurya Pandey"/></a>
    </td>
    <td align="center" width="25%">
      <a href="https://github.com/sparshshakya2004-cloud"><img src="docs/assets/team/sparsh.svg" width="76" alt="Sparsh Shakya"/></a><br/>
      <strong>Sparsh Shakya</strong><br/>
      <a href="https://github.com/Yogendra0926/Driving_School_Management_System/commit/6401f0a">Retrieval &amp; scheduling</a><br/><br/>
      <a href="https://github.com/sparshshakya2004-cloud"><img src="https://img.shields.io/badge/GitHub-17254a?logo=github&amp;logoColor=white" alt="GitHub profile for Sparsh Shakya"/></a>
    </td>
  </tr>
<<<<<<< Updated upstream
</table>Installation
Fastest way to try the demo · Install Git, Python 3.11 and Docker with Compose 2.24 or later. On Windows, open PowerShell.
=======
</table>

## Installation

**Fastest way to try the demo** · Install [Git](https://git-scm.com/downloads), Python 3.11 and Docker with Compose 2.24 or later. On Windows, open PowerShell.

```powershell
>>>>>>> Stashed changes
git clone https://github.com/Yogendra0926/Driving_School_Management_System.git
cd Driving_School_Management_System
py -3.11 configure.py
docker compose up --build
On Linux, use python3.11 configure.py. Run configuration only on a fresh checkout. It creates a private .env. Compose starts a MySQL demo instance, applies migrations and runs the demo seed when enabled.
Service	Local address
Docker web app	localhost:5173
Native Next.js server	localhost:3000
FastAPI	Health · Swagger UI · ReDoc
Sign in with owner@drivora.test and the generated DEMO_PASSWORD from the root .env. The [demo guide](docs/DEMO.md) lists the other accounts. Use the same hostname throughout a session so the browser sends the correct cookies.
<details>
<summary><strong>Windows without Docker · Development and demo startup</strong></summary>
Start from a separate fresh checkout. Install Node.js 24 with npm, Python 3.11 and MySQL Server 8.0 in the default Windows location. Use three PowerShell terminals from the repository root. Wait for each service to be ready before starting the next.
# 1. Dedicated local MySQL instance on port 3368
.\local-mysql.ps1

# 2. Dependencies, migrations, demo data and API on port 8000
.\run.ps1

# 3. Next.js development server on port 3000
cd frontend
npm.cmd run dev
For later demos, keep MySQL running, stop the development servers and run .\run-fast.ps1 from the root. It starts the API and a production Next.js build. It checks frontend/src timestamps and the build ID, so rebuild manually after changing dependencies or build configuration. It does not apply migrations.

For manual dependency setup on a configured checkout, use the following commands. Check that DATABASE_URL targets your development database before applying migrations.
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
npm.cmd ci --prefix frontend
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m uvicorn main:app --port 8000
See [setup details](docs/SETUP.md) for manual demo initialization, existing MySQL installations and Linux instructions.
</details><details>
<summary><strong>Environment variables and optional integrations</strong></summary>
Start from .env.example. Keep generated values out of commits, screenshots and issue reports.
Variable	Purpose	Required	Example
APP_ENV	Runtime mode	Demo	development
DATABASE_URL	SQLAlchemy MySQL or TiDB connection	Yes	Private URL using mysql+pymysql
MYSQL_PASSWORD	Local database account	Compose	Generated locally
JWT_SECRET_KEY	Sign access tokens	Yes	Generated locally
ACCESS_TOKEN_EXPIRE_MINUTES	Access lifetime	Optional	30
DEMO_MODE, DEMO_PASSWORD	Enable and sign in to the synthetic demo	Demo	true, generated password
FRONTEND_URL, BACKEND_URL	Expected origins and backend routing	Configure for deployment	http://localhost:3000, http://localhost:8000
BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME	[Email verification](docs/SETUP.md#brevo-email-verification) and recovery	Email flows	Verified sender
OTP_LENGTH, OTP_EXPIRY_MINUTES, OTP_RESEND_COOLDOWN_SECONDS, OTP_MAX_ATTEMPTS	Verification policy	Optional	See template
RESET_TOKEN_EXPIRY_MINUTES	Password recovery window	Optional	See template
GEMINI_API_KEY, GEMINI_MODEL, GEMINI_EMBEDDING_MODEL	Generated answers and semantic retrieval	Optional	gemini-embedding-001 for embeddings
RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET	Test checkout and webhook verification	Gateway only	Test credentials
</details>Architecture
```mermaid
flowchart TD
    U["Five user roles"] --> N["Next.js dashboard"]
    N --> Q["TanStack Query and Axios"]
    Q -->|HTTP| A["FastAPI"]
    A --> S["Session and role checks"]
    S --> C["School operations"]
    S --> R["Knowledge retrieval"]
    R -.-> G["Gemini"]
    C --> P["Lesson planner"]
    C --> D[("MySQL or TiDB")]
    P --> D
    C -.-> X["Brevo and Razorpay"]
    D --> W["WebSocket update check"]
    W -->|Refresh queries| Q
    classDef web fill:#153475,color:#fff,stroke:#85cdff
    classDef service fill:#422680,color:#fff,stroke:#beaaff
    classDef store fill:#075858,color:#fff,stroke:#78ebd6
    class N,Q,W web
    class A,S,C,P,R service
    class D store
```
The browser sends cookie-authenticated requests through the Next.js API rewrite. FastAPI checks the user’s permissions, runs the relevant business logic and uses SQLAlchemy Core for database operations. The dashboard listens for change signals and refreshes its authorised view.
Tech stack
<p>
  <img src="https://skillicons.dev/icons?i=nextjs,react,tailwind,python,fastapi,mysql,docker,githubactions&amp;perline=8" alt="Next.js, React, Tailwind, Python, FastAPI, MySQL, Docker and GitHub Actions"/>
</p>Technology	Purpose	Implementation
Next.js 16, React 19, JavaScript, Tailwind CSS	Role-specific screens	[Routes](frontend/src/app/) and [components](frontend/src/components/)
TanStack Query, Axios, FullCalendar, Recharts, Leaflet	Server data, calendar, charts and maps	[Dashboard](frontend/src/components/dashboard/)
Python 3.11, FastAPI, Pydantic, Uvicorn	HTTP and WebSocket services	[API entry point](backend/main.py)
SQLAlchemy Core, PyMySQL, Alembic	MySQL 8 or TiDB Cloud storage and migrations	[Models](backend/db.py) and [revisions](backend/migrations/versions/)
OR-Tools, APScheduler, ReportLab	Batch scheduling, reminders and reports	[Planner](backend/schedule.py) and [finance](backend/finance.py)
NumPy, Gemini	Retrieval and optional text generation	[Knowledge engine](backend/rag.py)
Docker Compose, PowerShell, GitHub Actions	Local startup and automated checks	[Compose](docker-compose.yml) and [CI](.github/workflows/ci.yml)
<details>
<summary><strong>Repository map</strong></summary>Path	Responsibility
[](frontend/src/app/)	Public pages, registration, login and role-specific routes
[](frontend/src/context/) · [services/](frontend/src/services/)	Session state, WebSocket updates and HTTP calls
[auth.py](backend/auth.py) · [recovery.py](backend/recovery.py)	Login, session rotation and password recovery
[commands.py](backend/commands.py) · [catalog.py](backend/catalog.py)	School actions, admissions and course checkout
[](backend/knowledge/)	Retrieval metadata, passages and vector index
[](backend/tests/) · [](frontend/tests/)	API and browser tests
[configure.py](configure.py) · [run.ps1](run.ps1) · [run-fast.ps1](run-fast.ps1)	Local configuration, first run and repeat demos
[](docs/)	Setup, operations, [deployment](docs/DEPLOYMENT.md) and testing
</details>Access and security
Action	Owner	Office	Instructor	Student	Parent
View lesson schedule	School	School	Assigned	Own	Linked
Create or move lessons	Yes	Yes	—	Own	—
Run trials and book RTO tests	Yes	Yes	—	—	—
Record lesson progress	Yes	Yes	Assigned	—	—
Report a breakdown	Yes	Yes	Yes	—	—
Verify documents and update licences	Yes	Yes	—	—	—
View learner statements	Yes	Yes	—	Own	Linked
Manage shifts and school policy	Yes	—	—	—	—
Export school metrics	Yes	—	—	—	—
Linked means a student connected through a guardian record. Assigned means the instructor’s permitted learners or lessons. A dash means the role does not perform that action.
<details>
<summary><strong>How requests are checked</strong></summary>- Argon2 hashes passwords. A signed JWT identifies the user and session. The server stores a SHA-256 digest of the refresh token and rotates it on renewal.
- Access and refresh cookies are HttpOnly, scoped to /api and use SameSite Strict. Production mode sets Secure. The server checks the origin on POST requests, with separate signature validation for the payment webhook.
- Pydantic validates typed requests. Dynamic school actions have additional checks in the command handler. Database operations use SQLAlchemy expressions and bound values.
- Login and OTP request limits are local to a server process. The identity cache can reuse a verified user for up to five seconds. Review these boundaries before running multiple workers.
- The demo accounting model is simplified. Review permissions, file retention, backups and financial rules before onboarding real learners.
</details>API
56 HTTP operations across the registered FastAPI routes, plus one WebSocket at /api/ws. This count includes compatibility aliases. The dynamic action dispatcher counts once.
Request	What it does	Access
GET /api/school	List courses and instructors	Public
GET /api/availability/slots	Find lesson times	Signed in
POST /api/lessons/book	Reserve a lesson	Staff or student
GET /api/students/{student_id}/profile	Fetch a learner record	Permitted learner scope
GET /api/metrics	Summarise a date range	Owner
POST /api/ai/chat	Ask a school question	Signed in
[Full route catalogue and examples](docs/API.md) · Local Swagger UI · OpenAPI JSON
Database
30 application tables share one account model. A booking points to users twice, once for the student and once for the instructor. An enrollment connects a student to a course. A ledger entry counts lesson credits, while a transaction records money.
<details>
<summary><strong>Core entity relationships and table directory</strong></summary>```mermaid
erDiagram
    users ||--o{ enrollments : joins
    courses ||--o{ enrollments : offers
    users ||--o{ bookings : learns
    users ||--o{ bookings : teaches
    vehicles o|--o{ bookings : assigned
    bookings o|--o{ ledger : affects
    users ||--o{ ledger : holds
    users ||--o| licences : tracks
    bookings ||--o| rto_tests : records
    users {
        int id PK
        string email UK
        string role
    }
    courses {
        int id PK
        string name UK
    }
    enrollments {
        int id PK
        int student FK
        int course FK
    }
    vehicles {
        int id PK
        string registration UK
    }
    bookings {
        int id PK
        int student FK
        int teacher FK
        int vehicle FK
        datetime start
        datetime end
    }
    ledger {
        int id PK
        int student FK
        int booking FK
        int available
        int reserved
        int consumed
    }
    licences {
        int id PK
        int student FK, UK
        date expiry
    }
    rto_tests {
        int id PK
        int booking FK, UK
        string result
    }
```
Each student has at most one licence record. Each RTO booking has at most one test result. A new attempt needs a new booking. The unique parent and student pair in guardians prevents duplicate links.

<<<<<<< Updated upstream
[Full table directory](docs/TABLES.md) · [Database design](docs/DATABASE.md) · [Index migration](backend/migrations/versions/008.py)
</details>Performance
Change	Implementation	Expected benefit
Database connections	Pool reuse with an idle-time health check	Fewer checks on recently used connections
Indexed lookups	Composite indexes for bookings, finance, licence dates and user roles	Narrower searches on common filters
Dashboard reads	Parallel independent queries and document metadata without file bytes	Less serial waiting and smaller responses
Browser cache	React Query keeps state fresh for 60 seconds and groups invalidations	Fewer repeat requests on navigation
Token renewal	Axios shares a pending refresh across simultaneous requests	Avoids duplicate refresh attempts
Rendering	Dynamic imports for the calendar, analytics, chat and maps. The grid debounces search by 250 ms.	Less work at first render and while typing
Demo startup	Reuse the production build when source files have not changed	Avoids unnecessary rebuilds
The dashboard still requests a shared /api/state snapshot. Use the API’s Server-Timing header and browser network traces to measure changes. No benchmark speedup is claimed.
School assistant
A learner can ask “What does the Car + Licence course include?” The chat service retrieves relevant passages from a school brief. For current slots or private balances it directs users to the corresponding dashboard.
<details>
<summary><strong>Retrieval, citations and offline behaviour</strong></summary>```mermaid
flowchart TD
    A["School question"] --> B{"Within scope?"}
    B -->|No| C["Give a scope or navigation response"]
    B -->|Yes| D["Search indexed passages"]
    E["School PDF or local brief"] --> F["Overlapping text chunks"]
    F --> D
    D --> G{"Gemini available?"}
    G -->|Yes| H["Generate from retrieved context"]
    G -->|No| I["Use matching text"]
    H --> J["Store conversation and sources"]
    I --> J
```
The retriever checks for a PDF in backend/knowledge/ or a local .local/brief.txt. Supply an authorised source when running locally. The files in the repository include index data, but the loader also checks the original source. A PDF requires PyMuPDF or pypdf.

The engine combines lexical matches with normalised NumPy vectors when Gemini embeddings are available. It retrieves up to four passages by default. The API stores messages and citations and supports clearing chat history. The owner can request a rebuild.
</details>Testing
[GitHub Actions](.github/workflows/ci.yml) runs on pushes and pull requests. Its workflow includes MySQL, Ruff, Pytest, an ESLint check, a Next.js build and Chromium tests with Playwright.
<details>
<summary><strong>Local checks and isolated load testing</strong></summary>
Follow the [test setup](docs/TESTING.md) first. The backend harness expects a local drivora_demo configuration and resets records in a disposable drivora_test database. Use a local demo stack for browser tests.
cd backend
..\.venv\Scripts\ruff.exe check .
..\.venv\Scripts\python.exe -m pytest -q
cd ../frontend
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test -- --workers=1
The suites cover OTPs, session recovery, booking races, outages, cancellation credits, test outcomes and payment webhooks.

[seed_tidb_loadtest.py](backend/seed_tidb_loadtest.py) prepares synthetic SQL and a separate verification script under .local/. It does not run a traffic benchmark. Import its output only into the dedicated divora_loadtest database, never the active school database. Keep the generated password file private.
</details>Roadmap
=======
On Linux, use `python3.11 configure.py`. Run configuration only on a fresh checkout. It creates a private `.env`. Compose starts a MySQL demo instance, applies migrations and runs the demo seed when enabled.

| Service | Local address |
| --- | --- |
| Docker web app | [localhost:5173](http://localhost:5173) |
| Native Next.js server | [localhost:3000](http://localhost:3000) |
| FastAPI | [Health](http://localhost:8000/api/health) · [Swagger UI](http://localhost:8000/docs) · [ReDoc](http://localhost:8000/redoc) |

Sign in with **`owner@drivora.test`** and the generated `DEMO_PASSWORD` from the root `.env`. The [demo guide](docs/DEMO.md) lists the other accounts. Use the same hostname throughout a session so the browser sends the correct cookies.

<details>
<summary><strong>Windows without Docker · Development and demo startup</strong></summary>

Start from a separate fresh checkout. Install Node.js 24 with npm, Python 3.11 and MySQL Server 8.0 in the default Windows location. Use three PowerShell terminals from the repository root. Wait for each service to be ready before starting the next.

```powershell
# 1. Dedicated local MySQL instance on port 3368
.\local-mysql.ps1

# 2. Dependencies, migrations, demo data and API on port 8000
.\run.ps1

# 3. Next.js development server on port 3000
cd frontend
npm.cmd run dev
```

For later demos, keep MySQL running, stop the development servers and run `.\run-fast.ps1` from the root. It starts the API and a production Next.js build. It checks `frontend/src` timestamps and the build ID, so rebuild manually after changing dependencies or build configuration. It does not apply migrations.

For manual dependency setup on a configured checkout, use the following commands. Check that `DATABASE_URL` targets your development database before applying migrations.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
npm.cmd ci --prefix frontend
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m uvicorn main:app --port 8000
```

See [setup details](docs/SETUP.md) for manual demo initialization, existing MySQL installations and Linux instructions.

</details>

<details>
<summary><strong>Environment variables and optional integrations</strong></summary>

Start from [`.env.example`](.env.example). Keep generated values out of commits, screenshots and issue reports.

| Variable | Purpose | Required | Example |
| --- | --- | --- | --- |
| `APP_ENV` | Runtime mode | Demo | `development` |
| `DATABASE_URL` | SQLAlchemy MySQL or TiDB connection | Yes | Private URL using `mysql+pymysql` |
| `MYSQL_PASSWORD` | Local database account | Compose | Generated locally |
| `JWT_SECRET_KEY` | Sign access tokens | Yes | Generated locally |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access lifetime | Optional | `30` |
| `DEMO_MODE`, `DEMO_PASSWORD` | Enable and sign in to the synthetic demo | Demo | `true`, generated password |
| `FRONTEND_URL`, `BACKEND_URL` | Expected origins and backend routing | Configure for deployment | `http://localhost:3000`, `http://localhost:8000` |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` | [Email verification](docs/SETUP.md#brevo-email-verification) and recovery | Email flows | Verified sender |
| `OTP_LENGTH`, `OTP_EXPIRY_MINUTES`, `OTP_RESEND_COOLDOWN_SECONDS`, `OTP_MAX_ATTEMPTS` | Verification policy | Optional | See template |
| `RESET_TOKEN_EXPIRY_MINUTES` | Password recovery window | Optional | See template |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_EMBEDDING_MODEL` | Generated answers and semantic retrieval | Optional | `gemini-embedding-001` for embeddings |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Test checkout and webhook verification | Gateway only | Test credentials |

</details>

## Architecture

```mermaid
flowchart TD
    U["Five user roles"] --> N["Next.js dashboard"]
    N --> Q["TanStack Query and Axios"]
    Q -->|HTTP| A["FastAPI"]
    A --> S["Session and role checks"]
    S --> C["School operations"]
    S --> R["Knowledge retrieval"]
    R -.-> G["Gemini"]
    C --> P["Lesson planner"]
    C --> D[("MySQL or TiDB")]
    P --> D
    C -.-> X["Brevo and Razorpay"]
    D --> W["WebSocket update check"]
    W -->|Refresh queries| Q
    classDef web fill:#153475,color:#fff,stroke:#85cdff
    classDef service fill:#422680,color:#fff,stroke:#beaaff
    classDef store fill:#075858,color:#fff,stroke:#78ebd6
    class N,Q,W web
    class A,S,C,P,R service
    class D store
```

The browser sends cookie-authenticated requests through the Next.js API rewrite. FastAPI checks the user’s permissions, runs the relevant business logic and uses SQLAlchemy Core for database operations. The dashboard listens for change signals and refreshes its authorised view.

## Tech stack

<p>
  <img src="https://skillicons.dev/icons?i=nextjs,react,tailwind,python,fastapi,mysql,docker,githubactions&amp;perline=8" alt="Next.js, React, Tailwind, Python, FastAPI, MySQL, Docker and GitHub Actions"/>
</p>

| Technology | Purpose | Implementation |
| --- | --- | --- |
| Next.js 16, React 19, JavaScript, Tailwind CSS | Role-specific screens | [Routes](frontend/src/app/) and [components](frontend/src/components/) |
| TanStack Query, Axios, FullCalendar, Recharts, Leaflet | Server data, calendar, charts and maps | [Dashboard](frontend/src/components/dashboard/) |
| Python 3.11, FastAPI, Pydantic, Uvicorn | HTTP and WebSocket services | [API entry point](backend/main.py) |
| SQLAlchemy Core, PyMySQL, Alembic | MySQL 8 or TiDB Cloud storage and migrations | [Models](backend/db.py) and [revisions](backend/migrations/versions/) |
| OR-Tools, APScheduler, ReportLab | Batch scheduling, reminders and reports | [Planner](backend/schedule.py) and [finance](backend/finance.py) |
| NumPy, Gemini | Retrieval and optional text generation | [Knowledge engine](backend/rag.py) |
| Docker Compose, PowerShell, GitHub Actions | Local startup and automated checks | [Compose](docker-compose.yml) and [CI](.github/workflows/ci.yml) |

<details>
<summary><strong>Repository map</strong></summary>

| Path | Responsibility |
| --- | --- |
| [frontend/src/app/](frontend/src/app/) | Public pages, registration, login and role-specific routes |
| [frontend/src/context/](frontend/src/context/) · [services/](frontend/src/services/) | Session state, WebSocket updates and HTTP calls |
| [backend/auth.py](backend/auth.py) · [recovery.py](backend/recovery.py) | Login, session rotation and password recovery |
| [backend/commands.py](backend/commands.py) · [catalog.py](backend/catalog.py) | School actions, admissions and course checkout |
| [backend/knowledge/](backend/knowledge/) | Retrieval metadata, passages and vector index |
| [backend/tests/](backend/tests/) · [frontend/tests/](frontend/tests/) | API and browser tests |
| [configure.py](configure.py) · [run.ps1](run.ps1) · [run-fast.ps1](run-fast.ps1) | Local configuration, first run and repeat demos |
| [docs/](docs/) | Setup, operations, [deployment](docs/DEPLOYMENT.md) and testing |

</details>

## Access and security

| Action | Owner | Office | Instructor | Student | Parent |
| --- | :---: | :---: | :---: | :---: | :---: |
| View lesson schedule | School | School | Assigned | Own | Linked |
| Create or move lessons | Yes | Yes | — | Own | — |
| Run trials and book RTO tests | Yes | Yes | — | — | — |
| Record lesson progress | Yes | Yes | Assigned | — | — |
| Report a breakdown | Yes | Yes | Yes | — | — |
| Verify documents and update licences | Yes | Yes | — | — | — |
| View learner statements | Yes | Yes | — | Own | Linked |
| Manage shifts and school policy | Yes | — | — | — | — |
| Export school metrics | Yes | — | — | — | — |

**Linked** means a student connected through a guardian record. **Assigned** means the instructor’s permitted learners or lessons. A dash means the role does not perform that action.

<details>
<summary><strong>How requests are checked</strong></summary>

- Argon2 hashes passwords. A signed JWT identifies the user and session. The server stores a SHA-256 digest of the refresh token and rotates it on renewal.
- Access and refresh cookies are HttpOnly, scoped to `/api` and use SameSite Strict. Production mode sets Secure. The server checks the origin on POST requests, with separate signature validation for the payment webhook.
- Pydantic validates typed requests. Dynamic school actions have additional checks in the command handler. Database operations use SQLAlchemy expressions and bound values.
- Login and OTP request limits are local to a server process. The identity cache can reuse a verified user for up to five seconds. Review these boundaries before running multiple workers.
- The demo accounting model is simplified. Review permissions, file retention, backups and financial rules before onboarding real learners.

</details>

## API

**56 HTTP operations** across the registered FastAPI routes, plus **one WebSocket** at `/api/ws`. This count includes compatibility aliases. The dynamic action dispatcher counts once.

| Request | What it does | Access |
| --- | --- | --- |
| `GET /api/school` | List courses and instructors | Public |
| `GET /api/availability/slots` | Find lesson times | Signed in |
| `POST /api/lessons/book` | Reserve a lesson | Staff or student |
| `GET /api/students/{student_id}/profile` | Fetch a learner record | Permitted learner scope |
| `GET /api/metrics` | Summarise a date range | Owner |
| `POST /api/ai/chat` | Ask a school question | Signed in |

[Full route catalogue and examples](docs/API.md) · [Local Swagger UI](http://localhost:8000/docs) · [OpenAPI JSON](http://localhost:8000/openapi.json)

## Database

**30 application tables** share one account model. A booking points to `users` twice, once for the student and once for the instructor. An enrollment connects a student to a course. A ledger entry counts lesson credits, while a transaction records money.

<details>
<summary><strong>Core entity relationships and table directory</strong></summary>

```mermaid
erDiagram
    users ||--o{ enrollments : joins
    courses ||--o{ enrollments : offers
    users ||--o{ bookings : learns
    users ||--o{ bookings : teaches
    vehicles o|--o{ bookings : assigned
    bookings o|--o{ ledger : affects
    users ||--o{ ledger : holds
    users ||--o| licences : tracks
    bookings ||--o| rto_tests : records
    users {
        int id PK
        string email UK
        string role
    }
    courses {
        int id PK
        string name UK
    }
    enrollments {
        int id PK
        int student FK
        int course FK
    }
    vehicles {
        int id PK
        string registration UK
    }
    bookings {
        int id PK
        int student FK
        int teacher FK
        int vehicle FK
        datetime start
        datetime end
    }
    ledger {
        int id PK
        int student FK
        int booking FK
        int available
        int reserved
        int consumed
    }
    licences {
        int id PK
        int student FK, UK
        date expiry
    }
    rto_tests {
        int id PK
        int booking FK, UK
        string result
    }
```

Each student has at most one licence record. Each RTO booking has at most one test result. A new attempt needs a new booking. The unique parent and student pair in `guardians` prevents duplicate links.

[Full table directory](docs/TABLES.md) · [Database design](docs/DATABASE.md) · [Index migration](backend/migrations/versions/008.py)

</details>

## Performance

| Change | Implementation | Expected benefit |
| --- | --- | --- |
| Database connections | Pool reuse with an idle-time health check | Fewer checks on recently used connections |
| Indexed lookups | Composite indexes for bookings, finance, licence dates and user roles | Narrower searches on common filters |
| Dashboard reads | Parallel independent queries and document metadata without file bytes | Less serial waiting and smaller responses |
| Browser cache | React Query keeps state fresh for 60 seconds and groups invalidations | Fewer repeat requests on navigation |
| Token renewal | Axios shares a pending refresh across simultaneous requests | Avoids duplicate refresh attempts |
| Rendering | Dynamic imports for the calendar, analytics, chat and maps. The grid debounces search by 250 ms. | Less work at first render and while typing |
| Demo startup | Reuse the production build when source files have not changed | Avoids unnecessary rebuilds |

The dashboard still requests a shared `/api/state` snapshot. Use the API’s `Server-Timing` header and browser network traces to measure changes. No benchmark speedup is claimed.

## School assistant

A learner can ask **“What does the Car + Licence course include?”** The chat service retrieves relevant passages from a school brief. For current slots or private balances it directs users to the corresponding dashboard.

<details>
<summary><strong>Retrieval, citations and offline behaviour</strong></summary>

```mermaid
flowchart TD
    A["School question"] --> B{"Within scope?"}
    B -->|No| C["Give a scope or navigation response"]
    B -->|Yes| D["Search indexed passages"]
    E["School PDF or local brief"] --> F["Overlapping text chunks"]
    F --> D
    D --> G{"Gemini available?"}
    G -->|Yes| H["Generate from retrieved context"]
    G -->|No| I["Use matching text"]
    H --> J["Store conversation and sources"]
    I --> J
```

The retriever checks for a PDF in `backend/knowledge/` or a local `.local/brief.txt`. Supply an authorised source when running locally. The files in the repository include index data, but the loader also checks the original source. A PDF requires PyMuPDF or pypdf.

The engine combines lexical matches with normalised NumPy vectors when Gemini embeddings are available. It retrieves up to four passages by default. The API stores messages and citations and supports clearing chat history. The owner can request a rebuild.

</details>

## Testing

[GitHub Actions](.github/workflows/ci.yml) runs on pushes and pull requests. Its workflow includes MySQL, Ruff, Pytest, an ESLint check, a Next.js build and Chromium tests with Playwright.

<details>
<summary><strong>Local checks and isolated load testing</strong></summary>

Follow the [test setup](docs/TESTING.md) first. The backend harness expects a local `drivora_demo` configuration and resets records in a disposable `drivora_test` database. Use a local demo stack for browser tests.

```powershell
cd backend
..\.venv\Scripts\ruff.exe check .
..\.venv\Scripts\python.exe -m pytest -q
cd ../frontend
npm.cmd run lint
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test -- --workers=1
```

The suites cover OTPs, session recovery, booking races, outages, cancellation credits, test outcomes and payment webhooks.

[`seed_tidb_loadtest.py`](backend/seed_tidb_loadtest.py) prepares synthetic SQL and a separate verification script under `.local/`. It does not run a traffic benchmark. Import its output only into the dedicated **`divora_loadtest`** database, never the active school database. Keep the generated password file private.

</details>

## Roadmap

>>>>>>> Stashed changes
- [x] Role-based workspaces and learner self-booking
- [x] Outage recovery and waitlist scheduling
- [x] Knowledge retrieval with a local fallback
- [ ] Proposed · Split the shared dashboard snapshot into smaller queries
- [ ] Proposed · Measure booking latency across concurrent school workloads
- [ ] Proposed · Support multiple school branches with independent schedules
<<<<<<< Updated upstream
Contributing
1. Fork the repository and create a branch with git switch -c feature/short-description.
2. Make one focused change. Add a regression test for any booking or permission rule you change.
3. Run the relevant checks and commit with a message that explains the outcome.
4. Open a pull request with the problem, solution, test results and screenshots for visible changes. Exclude local credentials and learner data.
Licence and acknowledgements
The repository does not specify a software licence. Thanks to the maintainers of Next.js, FastAPI, SQLAlchemy, OR-Tools and the other tools used by Drivora.
=======

## Contributing

1. Fork the repository and create a branch with `git switch -c feature/short-description`.
2. Make one focused change. Add a regression test for any booking or permission rule you change.
3. Run the relevant [checks](#testing) and commit with a message that explains the outcome.
4. Open a pull request with the problem, solution, test results and screenshots for visible changes. Exclude local credentials and learner data.

## Licence and acknowledgements

The repository does not specify a software licence. Thanks to the maintainers of Next.js, FastAPI, SQLAlchemy, OR-Tools and the other [tools](#tech-stack) used by Drivora.

---

>>>>>>> Stashed changes
<p align="center">
  <strong>Drivora</strong> · Built by <a href="#team">Team Drivora</a>.<br/>
  Thanks for exploring the project. If it helped you, <a href="https://github.com/Yogendra0926/Driving_School_Management_System">give it a star</a>.<br/>
  <a href="#drivora">Back to top ↑</a>
</p>
