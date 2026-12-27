# Five minutes at FirstGear

All accounts use the shared generated DEMO_PASSWORD from .env. Keep it off the projected screen.

| Role | Email |
|---|---|
| Owner | owner@drivora.test |
| Office | office1@drivora.test or office2@drivora.test |
| Instructor | coach1@drivora.test through coach10@drivora.test |
| Learner | student1@drivora.test through student120@drivora.test |
| Parent | parent1@drivora.test through parent5@drivora.test |

Open separate browser profiles for the owner, student1 and parent1. The first linked family is Rahul Mehta. Rahul Sharma is a separate new enquiry. Open Demo Center as owner. All changes affect MySQL. Demonstrate with synthetic information only.

| Time | Action |
|---|---|
| 0:00–0:30 | Explain the coordination problem across 120 learners, 10 instructors, 12 cars and 6 scooters. Point out which measures are today’s values and which use the date filter. |
| 0:30–1:00 | A opens Enquiries. Filter Rahul Sharma. Show his trial request. Convert with an initial password of 10 or more characters. Open Learners to see his existing details and credits. |
| 1:00–1:45 | Open Conflict check. Try tomorrow at 06:00 with Car 7 and show alternatives. Close without booking a replacement on Car 7. Run C for the morning waitlist. Inspect the calendar. For exactly eight affected Car 7 lessons, run D before C or restore between scenarios. |
| 1:45–2:30 | D blocks Car 7 for the next two days. Read the actual recovery summary. Show History and the new schedule. Try instructor leave separately after restoring the demo. |
| 2:30–3:15 | B opens Rahul Mehta’s report. Verify 12 completed and 8 remaining lessons. Compare reverse parking and hill starts. Explain evidence, safety flags and instructor confirmation. Identify rule-based mode when Gemini is absent. |
| 3:15–3:45 | E opens Licences. Show the first expiring record and the inbox. Explain the 30-day waiting rule, simulated tracking and manual document review. |
| 3:45–4:15 | F selects the half-paid INR 10,500 course. Record INR 1,000 with a fresh reference. Find the learner in Finance and download the updated invoice. |
| 4:15–4:45 | Open Analytics, choose This month and ask how much was collected. Review supporting values. Without Gemini, present the verified local metrics directly. |
| 4:45–5:00 | Compare unresolved incidents and recovered lessons from History. Separate observed results from expected savings. |

G traces yesterday’s 07:15 session using Car 1. Staff must verify the actual driver. No fine is added to a learner’s balance automatically.

## Repeat a clean scenario

Restoring erases all changes to the designated demo database, including added users, documents and financial records. Sign out other clients first. Use Demo Center → Restore demo data and type RESTORE. Alternatively, inside backend with the virtual environment active run `python seed.py --reset-demo`. With Compose use `docker compose exec api python seed.py --reset-demo`. The CLI and UI share the database-name and environment checks. Sign in again. The normal seed command skips populated databases. Server startup or the next scheduled job populates timed reminders.

