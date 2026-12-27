# HTTP and WebSocket interface

Open [Swagger](http://localhost:8000/docs) for methods, auth request bodies and response examples. The site uses same-origin /api through the Vite or nginx proxy. Cookie authentication is required except for the school catalogue, enquiries, registration, login, signed webhook and health check.

| Endpoint | Purpose |
|---|---|
| GET /api/school, /api/health | Public catalogue and database readiness |
| POST /api/enquiries | Name, phone, course ID, email and trial or notes |
| POST /api/login | Sign in with email and password. |
| POST /api/register | Submit email, password, name, phone, dob, address, emergencyName, emergency, vehicleType, licence and timing. Pickup and female instructor preference are optional. A 202 response requests email verification. Resubmit after 60 seconds to resend. |
| POST /api/register/verify | Send the same registration fields plus the six-digit string `code`. A successful verification creates the student and issues session cookies. |
| POST /api/forgot-password | Provide `email`. Only an active account receives a message. The public response does not indicate account status. |
| POST /api/reset-password | Submit `email`, `code` and the new `password` (10–128 characters). A valid code resets the password and revokes all sessions. |
| POST /api/recovery-code/{uid} | Owner only. Generate a replacement code for a verified handoff. |
| GET /api/availability | Student only. Supply day in YYYY-MM-DD and optional female preference. All times IST. |
| POST /api/refresh, /api/logout | Rotate or revoke HttpOnly cookies |
| GET /api/state | Current authorized dashboard data |
| POST /api/action/{action} | Transactional command with Idempotency-Key header |
| POST /api/files/{student}/{kind}, GET /api/files/{id} | Multipart file and private download |
| POST /api/extract/{id}, /api/draft/{lead} | Staff OCR preview and enquiry reply draft |
| GET /api/coach/{student}?hindi=true | Personal report |
| GET /api/metrics, POST /api/analyst | Owner only. Supply start and end ISO dates. Analyst body contains question. Add fmt=csv or fmt=pdf for metric downloads. |
| GET /api/report/{student} | Invoice statement, optional through transaction ID. Instructor accounts get payment history. |
| POST /api/order, /api/verify, /api/webhook | Razorpay test order, checkout verification and signed capture event |
| WS /api/ws | Authenticated update versions. Re-fetch state after reconnect. |

Each command needs a fresh 8–100 character key for a new intent. Reuse the key only for a retry of that intent. The first successful response is persisted. For book, read IDs from state and supply a future IST start.

```json
{"student":14,"teacher":4,"strict":true,"vehicle":1,"start":"2028-01-12T07:00","kind":"Practical"}
```

| Command group | Action names |
|---|---|
| Accounts | account, profile, shift, activate, password, link, read |
| CRM | enquiry, lead, trial, convert, enroll, verify |
| Lessons | book, repeat, wait, batch, reschedule, lesson, handover |
| Fleet | vehicle, maintenance, absence, breakdown, fine, investigate |
| Practice and licence | question, quiz, submit, licence, result |
| Finance and configuration | buy, confirmPurchase, cancelPurchase, transaction, course, settings, reset |

The single action route accepts dynamic objects. See commands.py and the corresponding frontend form definitions for per-action required fields. HTTP 401 indicates expired credentials, 403 denied access, 409 a state conflict and 422 a validation failure. A slot conflict may include detail.reason and detail.alternatives.

