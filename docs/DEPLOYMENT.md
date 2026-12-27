# Deployment notes

## Local demo

Generate .env once as described in SETUP.md and run `docker compose up --build`. The named MySQL volume persists across `docker compose down`. A second launch retains existing users. The API waits for a SQL readiness query, migrates, loads a missing demo and exposes /api/health before nginx starts. Use `docker compose ps` and `docker compose logs api` for diagnostics. Treat all logs as sensitive. Docker has its own MySQL volume independent of the Windows instance.

## Before a real deployment

1. Use a separate managed MySQL database with encrypted transport, encrypted backups and recovery drills. Reserve a migration credential and use minimal runtime permissions. Do not reuse Compose's demo database or secrets.
2. Set APP_ENV=production and DEMO_MODE=false. Remove DEMO_PASSWORD. Generate a new JWT secret, configure exact HTTPS origins and terminate TLS at a trusted proxy. Production cookies require HTTPS. Expose only the necessary paths and forward WebSocket upgrades. Restrict public access to Swagger and administrative paths.
3. Install requirements.lock and run Alembic with the migration account. Run `python bootstrap.py` in backend against the empty database for the initial owner, catalogue and practice questions. Add staff, vehicles and shifts before bookings. Operate one API worker for scheduled jobs.
4. Establish local privacy, retention, document review, incident response, access review, financial reconciliation, tax and refund procedures. Validate the configured waiting period, expiry rules and training content with qualified local personnel. The tax setting applies to new admission charges as an added percentage. Existing invoices are unchanged. The financial report is a school statement with a simplified recognition model.
5. Review file parsing, malware scanning, signed-link or private storage policy, API rate limits, MFA, secret rotation, accessibility and dependency upgrades. Reinforce deployment-specific proxy origin and IP handling. No production approval is implied by the local tests.

## Integrations

Gemini uses the official google-genai SDK. Only configure a model approved for the intended data. The coach sends structured evidence. The owner tool can return a selected aggregate snapshot and cannot execute arbitrary SQL. The draft assistant sees catalogue and trial context. OCR is opt-in and transfers the selected document to the model. Staff must review and confirm before writing fields. Use synthetic documents only during demonstrations. The client presents rule-based advice or local metrics on missing credentials and provider errors.

Razorpay is restricted to test checkout. The backend creates an order, checks checkout HMAC and fetches captured payment details. The webhook verifies the raw body before settlement. Configure the same webhook secret on the provider. Replays are deduplicated under the transaction lock. See [Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps) and [webhook validation](https://razorpay.com/docs/webhooks/validate-test/).

Email uses SSL SMTP, separate opt-in and an inbox delivery field. SMTP acceptance does not prove delivery to the recipient. Temporary failures retry up to two times within a day. WhatsApp delivery is unconfigured. The app never contacts an RTO system. The service worker caches static app assets only and does not support offline business writes.

