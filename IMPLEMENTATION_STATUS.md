# Drivora implementation checklist
- [x] 1 MySQL, migration, auth, roles, seed, design system
- [x] 2 CRM, admissions, courses, payments, staff, vehicles
- [x] 3 Scheduling, conflicts, attendance and entitlements
- [x] 4 Live updates, recovery, assessments, mock tests, licence and inbox
- [x] 5 Finance, payroll, reports, fines
- [x] 6 Gemini, fallback, OCR and enquiry adapter code
- [x] 7 Local QA, deployment files, demo and documentation
- [ ] Docker and hosted CI execution
- [ ] Live Gemini, Razorpay test checkout and SMTP verification
- [ ] Instructor review, accessibility audit, production readiness and full acceptance review

## Local evidence

- Dedicated MySQL 8.0.43 on 127.0.0.1 port 3368. Alembic reached 004. The upgrade added course purchases and reset codes without re-seeding the user's database.
- 27 Pytest cases passed on MySQL, with one third-party deprecation warning. The concurrency test submits two authenticated HTTP requests through separate clients. Exactly one conflicting request succeeded.
- Both new [student workflows](docs/STUDENT.md) passed twice in Chromium against drivora_test. These cover registration, demo purchase, password recovery, invoice access and office-confirmed payment. Gateway capture was tested with a stub.
- Two Chromium Playwright cases passed. These cover five roles, navigation, viewport checks, refresh and cross-session booking and cancellation. A subsequent money-input precision adjustment passed build and lint.
- Vite production build, TypeScript, ESLint and Ruff passed.
- External integrations were not exercised against real providers. No Docker executable was available.

See [the coverage matrix](docs/REQUIREMENTS_MATRIX.md) for limitations and the remaining product work. Completed checklist entries describe implementation phases, not a production certification.
