# Drivora API

[Return to Drivora](../README.md) · [Swagger UI](http://localhost:8000/docs) · [ReDoc](http://localhost:8000/redoc) · [OpenAPI](http://localhost:8000/openapi.json)

The application registers **56 HTTP operations and one WebSocket**. Counts include route aliases but exclude FastAPI’s own documentation and schema routes. All paths below include the `/api` prefix. Next.js forwards HTTP requests to FastAPI.

**Staff** means Owner or Office. **Permitted learner scope** covers staff, the student, a linked parent or an instructor with a live assignment. Protected requests use the access cookie. Supply `Content-Type: application/json` for JSON bodies and use multipart form data for uploads.

## Examples

Readiness check with a configured school database

```http
GET /api/health HTTP/1.1
Host: localhost:8000
```

```json
{"ok": true}
```

Example enquiry using synthetic contact details and an illustrative course ID

```http
POST /api/enquiries HTTP/1.1
Host: localhost:8000
Content-Type: application/json

{"name":"Demo Learner","phone":"9000000000","email":"learner@example.invalid","course":2,"trial":true}
```

An accepted enquiry returns the new record ID. The value below is illustrative.

```json
{"id": 42}
```

## Route catalogue

### Public school information

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| GET | `/api/health` | Check that the database returns settings ID 1. | Public |
| GET | `/api/school` | Read the course catalogue and instructor summaries. | Public |
| POST | `/api/enquiries` | Submit contact details and a course ID for follow-up. | Public |

### Registration and sessions

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| POST | `/api/register` | Request a registration code by email. | Public |
| POST | `/api/auth/register` | Request a registration code using the auth prefix. | Public |
| POST | `/api/register/resend-otp` | Request another registration code. | Public |
| POST | `/api/auth/resend-otp` | Resend the registration code using the auth prefix. | Public |
| POST | `/api/register/verify` | Submit the registration fields and code. Automatic login is optional. | Registration code |
| POST | `/api/auth/verify-email` | Verify registration and leave the user signed out. | Registration code |
| POST | `/api/login` | Verify credentials and set the access and refresh cookies. | Credentials |
| POST | `/api/auth/login` | Sign in using the auth prefix. | Credentials |
| POST | `/api/refresh` | Rotate a valid refresh session. | Refresh cookie |
| POST | `/api/logout` | Clear both cookies and revoke a matching session. | Refresh cookie if present |

### Account recovery

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| POST | `/api/forgot-password` | Request recovery instructions. | Public |
| POST | `/api/auth/forgot-password` | Request recovery using the auth prefix. | Public |
| POST | `/api/resend-reset-otp` | Request a new reset code. | Public |
| POST | `/api/auth/resend-reset-otp` | Request a new reset code using the auth prefix. | Public |
| POST | `/api/verify-reset-otp` | Exchange a valid code for a reset token. | Reset code |
| POST | `/api/auth/verify-reset-otp` | Verify a code using the auth prefix. | Reset code |
| POST | `/api/reset-password` | Set a replacement password and revoke existing sessions. | Valid recovery proof |
| POST | `/api/auth/reset-password` | Reset using the auth prefix. | Valid recovery proof |
| POST | `/api/recovery-code/{uid}` | Issue a code for an active user after an identity check by staff. | Owner |

### Dashboard, accounts and learner records

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| GET | `/api/bootstrap` | Fetch initial account, school and inbox information. | Signed in |
| GET | `/api/state` | Return the dashboard snapshot scoped to the current account. | Signed in |
| GET | `/api/notifications` | Page through the current inbox with limit_rows and offset. | Signed in |
| GET | `/api/history` | Read paginated activity history. | Staff |
| GET | `/api/students/{student_id}/profile` | Get enrollment, course, bookings, ledger and permitted financial and document data. | Permitted learner scope |
| POST | `/api/action/{action}` | Dispatch a named operation with an Idempotency-Key header. See command groups below. | Action-specific |
| POST | `/api/files/{student}/{kind}` | Upload a student document, signature or photo up to 5 MB. | Staff or student for own allowed types |
| GET | `/api/files/{i}` | Download a stored file by ID. | Staff or file owner |
| POST | `/api/extract/{i}` | Preview data extracted from an uploaded document. | Staff with AI configured |
| POST | `/api/draft/{lead}` | Draft an enquiry response for review. | Staff |
| GET | `/api/coach/{student}` | Request coaching feedback. Optional hindi=true. | Permitted learner scope |

### Availability and bookings

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| GET | `/api/availability` | Read practical times for a day, optionally filtering for a woman instructor. | Student |
| GET | `/api/availability/vehicles` | Check vehicles and their status for a time window. | Signed in |
| GET | `/api/availability/instructors` | Check instructors and shifts for a time window. | Signed in |
| GET | `/api/availability/slots` | Return candidate slots for a day and selected resources. | Signed in |
| POST | `/api/lessons/book` | Book a lesson. Trial and RTO types require staff. | Staff or student |
| GET | `/api/lessons/my-lessons` | Get lessons for the current role and learner scope. | Signed in |
| PATCH | `/api/lessons/{lesson_id}/reschedule` | Recheck the new time and move an eligible lesson. | Staff or owning student |
| PATCH | `/api/lessons/{lesson_id}/cancel` | Apply cancellation policy to an eligible lesson. | Staff or owning student |
| GET | `/api/admin/lessons` | Read the school schedule. | Staff |
| POST | `/api/admin/lessons` | Delegates to the same handler as lessons/book, including its permission checks. | Staff or student under booking rules |
| PATCH | `/api/admin/lessons/{lesson_id}/reassign` | Replace an instructor or vehicle on a scheduled or confirmed lesson. | Staff |
| POST | `/api/lessons/review` | Submit a rating and comment after a pass or licence completion. | Eligible student |

### Payments and reporting

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| POST | `/api/order` | Create a Razorpay test order for an eligible amount. | Student |
| POST | `/api/verify` | Verify checkout against the payment order. | Order owner and payment proof |
| POST | `/api/webhook` | Process a signed Razorpay capture event. | Webhook signature |
| GET | `/api/report/{student}` | Download an invoice or permitted instructor payslip. | Authorised account |
| GET | `/api/metrics` | Get school metrics by start and end date. Optional fmt=csv or fmt=pdf. | Owner |
| POST | `/api/analyst` | Ask about metrics for a date range. | Owner |

### School assistant

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| GET | `/api/ai/suggestions` | List suggested questions and index status. | Signed in |
| POST | `/api/ai/chat` | Ask a question with message and optional conversation_id. | Signed in |
| GET | `/api/ai/history` | Read personal conversations and messages. | Signed in |
| DELETE | `/api/ai/history` | Clear personal chat history or a selected conversation. | Signed in |
| POST | `/api/ai/rebuild-index` | Request a fresh search index from the configured source. | Owner |

## Change notifications

Connect to `/api/ws` using the appropriate WebSocket scheme, the session cookie and an allowed origin. Clients receive an initial version snapshot and change signals. Re-fetch permitted state after reconnecting. The stream can combine several changes and does not replay every intermediate edit.

## Action dispatcher

Use `POST /api/action/{action}` for operations such as learner enrollment, vehicle updates and licence tracking. Provide a fresh 8–100 character `Idempotency-Key` for a new operation. The server scopes the key to the user and returns the saved result on a retry. This mechanism belongs to the dispatcher, not every POST route.

Example payload for `POST /api/action/book` using illustrative IDs. Replace them with IDs from your own demo and a future time in IST.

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
