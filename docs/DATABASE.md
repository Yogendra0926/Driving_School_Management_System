# Database

MySQL 8, InnoDB, utf8mb4. Numeric amounts use DECIMAL(14,2). Primary keys are generated integers. Names below match SQL tables.

```mermaid
erDiagram
 users ||--o{ sessions : authenticates
 users ||--o{ guardians : linked
 courses ||--o{ enquiries : requested
 users o|--o{ enquiries : converts
 users ||--o{ enrollments : owns
 courses ||--o{ enrollments : defines
 users ||--o{ bookings : learns
 users ||--o{ bookings : teaches
 vehicles o|--o{ bookings : assigned
 vehicles o|--o{ outages : blocks
 users o|--o{ outages : absent
 bookings o|--o{ ledger : reserves
 users ||--o{ ledger : owns
 bookings ||--o| rto_tests : attempt
 users ||--o| licences : application
 users ||--o{ attempts : practices
 users ||--o{ documents : uploads
 users ||--o{ orders : pays
 users o|--o{ transactions : billed
 vehicles o|--o{ transactions : incurs
 vehicles ||--o{ fines : traced
 bookings o|--o{ fines : evidence
 users ||--o{ notifications : receives
 users ||--o{ event_stream : subscribes
 users o|--o{ audit : acts
```

The guardians join table references users twice. Instructor shifts and qualifications live in profile JSON. Lesson attendance, ratings, handovers and feedback live with a booking. Question IDs and submitted explanations are stored in attempts. The questions table retains retired rows. Commands stores per-user idempotent responses. Settings row 1 is both policy configuration and the school write lock. Documents are private database BLOBs, including signatures. Enforce encrypted disks and backups in hosting.

The ledger records signed changes in available, reserved and consumed units by component. Extra lessons use a distinct purchase reason and increase practical availability. Transactions are append-only through normal operations. Unique references protect charges and payments. Deactivation preserves history. A development restore deliberately clears all business tables while retaining migration metadata and the settings lock.

Run `python -m alembic upgrade head` inside backend before seeding. The baseline currently builds tables from SQLAlchemy metadata. Revision 002 permits pending issue dates and 003 adds the scoped stream. Freeze baseline DDL before evolving this into a long-lived production database. There is no automated destructive downgrade.


## Email verification

Migration 005 adds `email_otps`. An email and purpose pair has at most one active challenge. The row contains a keyed digest, salt, time sent, expiration, and remaining attempts. Registration data and plaintext codes are never stored there. A completed verification consumes the record in the same transaction as account creation or password change. A fresh request also prunes expired records.
