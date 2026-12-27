# Runtime and workflow design

```mermaid
flowchart TD
  A[React dashboard] --> B[Next.js API rewrite]
  B -->|HTTP| C[FastAPI single worker]
  A -->|WebSocket| C
  C --> D[Commands and role checks]
  D --> E[Availability and CP-SAT]
  D --> F[Decimal ledger and ReportLab]
  D --> G[(MySQL 8 InnoDB)]
  E --> G
  F --> G
  C --> H[APScheduler]
  H --> G
  C --> I[Gemini adapters]
  C --> J[Razorpay test gateway]
  G --> K[Committed stream and inbox]
  K --> C
```

The API is a modular monolith. db.py defines SQLAlchemy tables and operations. auth.py manages sessions. commands.py applies policies within the database transaction opened by main.py. schedule.py owns allocation and lifecycle changes. finance.py aggregates amounts and exports. The browser uses a role-filtered snapshot and refreshes React Query after a successful write or committed WebSocket invalidation. Owner and office observe audit changes. Other accounts receive scoped topic names. The WebSocket handler checks in-process version counters on a two-second receive timeout and checks the database at least every 30 seconds while connected. The client groups invalidations and polls state every minute if the socket is offline. This is a refresh stream, not guaranteed delivery of every intermediate event.

## Booking transaction

This diagram describes the action dispatcher. The dedicated lesson endpoints also take the school lock and check availability, but do not use the dispatcher's saved responses.

```mermaid
flowchart TD
 A[Validate request key] --> B[Lock settings row 1 and check session]
 B --> C{Idempotency key known?}
 C -->|Yes| D[Return prior result]
 C -->|No| E[Read balances, shifts, outages and intervals]
 E --> F{Feasible?}
 F -->|No| G[Roll back and explain alternatives]
 F -->|Yes| H[Write booking, ledger, audit, notices and recipient versions]
 H --> I[Commit]
 I --> J[Clients refetch authorized views]
```

With MySQL READ COMMITTED, a SELECT FOR UPDATE lock on settings row 1 serializes writers using this protocol. The lock is coarse but avoids ordering cycles across old and new resources. Retries cover MySQL 1205 and 1213. Every writer must use the same protocol. Direct SQL imports bypass these safeguards. Horizontal scaling would require sorted resource-day locks, transactional outbox processing and a shared notification bus such as Redis Pub/Sub with catch-up reads.

Times are local IST. The application converts the current instant to Asia/Kolkata before storing local DATETIME values. Calendar input is wall time without an offset. No cross-time-zone scheduling is supported. Intervals use start < other.end and end > other.start. Travel uses a configurable buffer and, if coordinates are supplied, an approximate 20 km/h straight-line estimate. These are planning estimates. The map requires network access.

CP-SAT chooses at most one assignment per waiting request and applies NoOverlap to optional learner, instructor and vehicle intervals. It considers four starts in a 135-minute window, preferring earlier requests, continuity and balanced load. The individual engine rechecks selected options before writing. Recovery attempts same-time substitution only. Started or unresolved lessons remain blocked for human review. No automatic time change occurs during recovery.

## Learner journey

```mermaid
flowchart TD
 A[Enquiry] --> B[Optional trial]
 A --> C[Admission]
 B --> C
 C --> D[Credits and itemized charges]
 D --> E[Reserve lesson]
 E --> F[Check in and start]
 F --> G[Complete and assess]
 E --> H[Cancel]
 H --> I{Policy consumes?}
 I -->|Yes| J[Consume once]
 I -->|No| K[Restore availability]
 G --> J
 G --> L[Progress and instructor review]
 L --> M[Simulated RTO record]
 M --> N[Reserve test day]
 N --> O[Result and follow-up]
```

## Metrics

| Measure | Definition |
|---|---|
| Revenue | Course, extra and assistance charges less discounts and refunds dated within the period. Tax and government pass-throughs excluded. This is simplified admission-date recognition. |
| Collections | Gross payments by receipt date, separate from charges. Collection percentage uses net payments over charges including tax and government fees. Timing can put it above 100%. |
| Estimated profit | Revenue less posted fuel, maintenance, expense and payroll entries. Unpaid wage accruals and depreciation are excluded. |
| Outstanding | Sum of positive learner balances across all dates. Refunds reopen balances. Credits require a separate discount. |
| Conversion | Converted enquiries divided by enquiries created in the period. |
| First pass | First decided RTO passes divided by learners with a first decided attempt in the period. |
| Utilization | Booked or completed scheduled hours over configured operating capacity less merged outage intervals. Includes simulator resources. |
| Completion | Active learners whose completed practical lessons meet their original allocation divided by active enrolments. |
| Cost per km | Posted vehicle expenses over latest odometer reading. Historical distance at entry may skew this indicator. |
| Payroll | Completed minutes times the current hourly rate divided by 60. Daily postings are unique per instructor and date. |
| Readiness | Latest assessment average as percentage, mean mock score and completion weighted 60/25/15 by default. Missing data contributes zero. Braking, awareness and road safety require instructor review when absent or below threshold. |

Empty denominators return zero. Today, active, free, upcoming, outstanding and current-month measures keep their own time scopes when other charts use a custom period.

