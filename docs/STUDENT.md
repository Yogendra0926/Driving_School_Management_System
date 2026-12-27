# Student enrollment and recovery

Existing users can edit the additional fields from the avatar → Edit profile. A new learner completes the profile and lesson preferences, then enters the six-digit email code. Only a successful verification creates an account and opens Courses. If the email is wrong, use Edit my details before requesting a fresh code. Registration does not create financial entries.

## Student chooses the package

1. Open Courses and choose Buy Course. Refresher purchases require confirmation of an existing driving licence and a lesson count.
2. Review the school fee, configured GST, total and amount due. Choose full payment or 50% now.
3. With Cash, UPI or Card at school, pay the school directly. An owner or receptionist checks the receipt in Finance → Pending course payments → Confirm payment, then enters a unique reference. An unconfirmed request can be cancelled. No credits are issued before confirmation.
4. Local demo simulates a payment and records it in this demo database. It moves no funds. With test credentials, Razorpay test checkout can be resumed from Courses. An open gateway order awaits confirmation and cannot be cancelled from the app once submitted to Razorpay.
5. Open Courses for the invoice and the private document and signature uploader. Finance shows the remaining balance. One active enrollment per learner is supported.
6. Open Schedule to check practical times by day and instructor preference. Staff must first add qualified instructors in Team with the correct shift and an available vehicle in Fleet. Availability is checked again on confirmation.

## Forgot password

Choose **Forgot password?** on the login page and enter your registered email. Only active accounts receive a Brevo email. Enter the latest six-digit code and the new password twice, then sign in again. Resetting the password revokes previous sessions. The public confirmation is the same for every address.

Registration and reset codes expire in five minutes. After five failed attempts, request a fresh code. Resending is available after one minute and invalidates the previous code. Never share these codes.

In a demo without Brevo, staff can help with password recovery. After verifying identity, an owner can issue a separate 15-minute recovery code in Settings. Use **I have a code** to enter it. Registration still requires email verification.

For owner lockout, a trusted local administrator can run the following from the project root and enter the owner's email. Do not share the printed code.

```powershell
.\.venv\Scripts\python.exe backend\recovery.py
```

Password changes also invalidate pending reset codes.

## Validation on a separate database

Use the backend pytest suite in TESTING.md to prepare drivora_test. Then build the frontend, install Playwright Chromium and run the following in frontend. The test UI runs on loopback port 8137 and its isolated API on 8138. Synthetic email codes stay inside the test process. This suite does not use or reseed drivora_demo.

```powershell
npm.cmd run build
npm.cmd test -- --config=student.playwright.ts
```
