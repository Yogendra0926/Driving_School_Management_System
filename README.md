<div align="center"><img src="docs/drivora-route.svg" width="100%" alt="Drivora — Driving School Management System. From enquiry to lessons to the RTO test." />Explore the workflow · Run locally · Meet the team · Read the docs
</div>Drivora
Drivora brings admissions, lesson scheduling, training records, licence paperwork and payments into one workspace for a driving school. The demo follows FirstGear Driving School in Pune, where learners book their own lessons and staff manage the timetable as plans change.
A morning at FirstGear
It’s 6:15 AM. A learner is waiting for pickup, and Car 7 won’t start.
1. Report the breakdown. Staff mark the car unavailable and identify the lessons affected.
2. Find a replacement. The scheduler checks vehicle availability, instructor shifts and existing bookings before reassigning a lesson.
3. Keep the learner informed. The learner receives an update and can check the revised booking.
4. Continue training. The instructor reviews previous feedback, records the skills practised and leaves notes for the next lesson.
[Walk through the five-minute demo →](docs/DEMO.md)
One school, five roles
Role	What they can do
Owner	Review revenue, outstanding fees, fleet costs and first-attempt pass rates.
Office staff	Convert enquiries into admissions, verify documents, collect fees and coordinate RTO bookings.
Instructor	Check the day’s lessons, record attendance, rate skills and report vehicle issues.
Student	Choose a course, book or reschedule lessons, practise road signs and follow licence progress.
Parent	Follow a linked learner’s schedule, progress and payment history.
How the school runs
Workflow	How Drivora handles it
Admissions	Carry enquiry details into enrollment, collect documents and capture signatures.
Scheduling	Check overlapping bookings, shifts, vehicle outages and pickup preferences. Track available, reserved and consumed lesson credits separately.
Training	Keep skill ratings and instructor feedback with each lesson so another instructor can pick up where the last one stopped.
Licence tracking	Track document checks, learner licence dates, test eligibility, results and reattempts.
Fleet	Record maintenance, fuel and insurance dates. Link a traffic fine to the vehicle and the relevant booking.
Finance	Record instalments, separate school charges from government fees, generate invoices and review instructor pay.
AI assistant	Retrieve relevant school information from the knowledge base and use Gemini when configured.
[!NOTE]
Drivora is a single-school hackathon project. Demo identities, training records and payments are synthetic. RTO workflows simulate school recordkeeping. Drivora has no government connection and cannot issue an official licence.

Team
<p align="center">
  <strong>Kishan Sharma</strong> &nbsp; · &nbsp;
  <strong>Yogendra Jain</strong> &nbsp; · &nbsp;
  <strong>Shaurya Pandey</strong> &nbsp; · &nbsp;
  <strong>Sparsh Shakya</strong>
</p>Quick start
For a fresh checkout, install Python 3.11 and Docker Compose 2.24+. Run these commands from PowerShell.
git clone https://github.com/Yogendra0926/Driving_School_Management_System.git
cd Driving_School_Management_System
py -3.11 configure.py
docker compose up --build
On Linux, use python3.11 configure.py. If you already have a local .env, keep it and skip configuration. Check that it points to a dedicated demo database before starting the stack.
Open	Address
Docker web app	localhost:5173
FastAPI interactive docs	localhost:8000/docs
API health check	localhost:8000/api/health
Sign in as owner@drivora.test with the generated DEMO_PASSWORD from the root .env. Keep that file private. The [demo guide](docs/DEMO.md) lists accounts for the other four roles.

For development without Docker, follow the [Windows and Linux setup guide](docs/SETUP.md). The Next.js development server uses localhost:3000. Configure [Brevo](docs/SETUP.md#brevo-email-verification) to test registration and password recovery by email.
Architecture
```mermaid
flowchart TD
    UI["Next.js and React"] -->|API requests| API["FastAPI"]
    API -->|WebSocket updates| UI
    API -->|SQLAlchemy Core| DB[("MySQL or TiDB")]
    API --> S["OR-Tools scheduling"]
    API --> R["School knowledge retrieval"]
    R -.-> G["Gemini"]
    API -.-> E["Brevo email"]
    API -.-> P["Razorpay test payments"]
```
Layer	Tools
[Frontend](frontend/)	Next.js, React, Tailwind CSS, TanStack Query, FullCalendar, Recharts
[Backend](backend/)	Python, FastAPI, SQLAlchemy Core, Alembic, OR-Tools, ReportLab
Authentication	Argon2 password hashing, JWT access tokens, HttpOnly cookies and database sessions
Testing	Pytest, Playwright, Ruff and ESLint
Documentation
Start here	What you’ll find
[Student guide](docs/STUDENT.md)	Enrollment, checkout, lesson booking and account recovery
[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API](docs/API.md)	System design, table relationships and endpoints
[Testing](docs/TESTING.md)	Local checks and disposable test database setup
[Requirements](docs/REQUIREMENTS_MATRIX.md) · [Implementation status](IMPLEMENTATION_STATUS.md)	Feature coverage, known gaps and verification notes
[Deployment](docs/DEPLOYMENT.md)	Hosting and configuration considerations
Use a disposable database for tests. The test suite resets business records. Before using real learner data, review privacy controls, school policies, practice questions and the simplified accounting model.
