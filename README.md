<div align="center">
  <img src="assets/drivora-hero.svg" alt="Drivora — automotive management platform" width="100%" />
  <br/><br/>
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-Backend-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" /></a>
  <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-API-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <a href="https://www.mysql.com/"><img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" /></a>
  <a href="https://ai.google.dev/"><img src="https://img.shields.io/badge/Gemini-AI-6750A4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini" /></a>
  <br/><br/>
  <b>One platform. Every learner. Every lesson. Every vehicle.</b>
  <br/>
  <sub>Driving School Management System</sub>
</div>Overview
Drivora is a unified driving-school management platform designed to replace fragmented spreadsheets, phone calls and manual timetables with connected operational workflows. It brings learner management, scheduling, fleet operations, licence tracking, payments and reporting into one system.
Learner journey
<div align="center"><img src="assets/workflow.svg" alt="Enquiry to licence workflow" width="100%" /></div>1. Enquiry: Capture contact details, course interest and trial requests.
2. Enrollment: Convert an enquiry into a learner profile and course enrollment.
3. Lessons: Schedule instructors and vehicles, track attendance and record progress.
4. Test: Track licence documents, test readiness and appointment status.
5. Licence: Record outcomes, follow-up lessons and completion.
Functional modules
Module	Responsibilities
Enquiry & CRM	Lead capture, follow-ups, trial lessons and conversion
Learner management	Profiles, course enrollment, documents and history
Scheduling	Lesson booking, rescheduling, availability and conflict checks
Instructor management	Shifts, lesson assignments, progress notes and teaching hours
Fleet management	Vehicles, availability, servicing, insurance and breakdowns
Licence workflow	Document status, learner licence dates and test tracking
Finance	Course fees, instalments, payment records and outstanding balances
Reporting	Revenue, course performance, fleet costs and conversion metrics
AI assistant	Gemini-powered assistance and conversation history
Notifications & audit	User notifications, event records and activity history
Architecture
```mermaid
flowchart TD
    A[Learner / Instructor / Admin] --> B[Web Interface]
    B --> C[FastAPI Backend]
    C --> D[Enrollment & Scheduling]
    C --> E[Fleet & Licence]
    C --> F[Finance & Reporting]
    C --> G[AI Assistant]
    D --> H[(MySQL)]
    E --> H
    F --> H
    G --> H
    G --> I[Gemini API]
```
Roles
- Administrator / owner: School operations, fleet, finances and reporting.
- Office staff: Enquiries, enrollment, paperwork and payment records.
- Instructor: Assigned lessons, attendance and learner progress.
- Learner: Course details, lesson booking, progress and licence status.
Database design
The database is organized around users, courses, enrollments, lessons, instructors, vehicles, licence workflows and payments. Supporting records include notifications, audit events, command results and AI conversations.

The exported schema includes notifications, event_stream, audit, commands, ai_conversations, ai_messages, settings and alembic_version. Foreign keys represent relationships; unique command keys can support retry-safe operations when enforced by the application.
Technology stack
- Backend: Python, FastAPI
- Database: MySQL
- AI: Google Gemini API
- Migrations: Alembic
- Interface: Web-based dashboards
Getting started
The following is a setup template. Use the actual repository paths and dependency files for your checkout.
git clone <repository-url>
cd <repository-directory>
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate
pip install -r requirements.txt
Configure the database connection and Gemini API key in the environment as expected by the backend. Never commit real credentials. Apply the repository's database migrations or import the provided SQL export as appropriate.
uvicorn <module>:app --reload
Replace <module> with the actual FastAPI entry module. FastAPI normally exposes interactive API documentation at /docs when enabled.
Core business rules
- Prevent overlapping bookings for the same instructor or vehicle.
- Track course lesson balances and cancellation policies.
- Maintain licence milestones and expiry reminders.
- Record vehicle unavailability and support lesson reassignment.
- Track partial payments and outstanding balances.
- Keep an audit trail for important operations.
Project scope
The modules and rules above describe the intended platform scope. Verify individual workflows against the current application before presenting them as fully implemented. The architecture is a logical overview, not a deployment diagram.
Repository assets
README.md
assets/
├── drivora-hero.svg
├── workflow.svg
└── team.svg
The hero and workflow graphics are original SVG assets with subtle motion. GitHub may display them as static images depending on its SVG rendering support. They remain readable without animation.
Meet the Team
The team behind Drivora.
<div align="center">
  <img src="assets/team.svg" alt="Drivora team: Yogendra Jain, Kishan Sharma, Sparsh Shakya, Shaurya Pandey" width="100%" />
</div>Contributing
Create a branch, make a focused change, test the affected workflows and open a pull request with a concise description.
<div align="center"><b>DRIVORA</b><br/>Driving School Management System</div>
