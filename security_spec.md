# CCAPAD Opportunity Hub — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Gate**: Every undefined path denies all reads and writes.
2. **PII Isolation**: User profiles (`/users/{uid}`), saved opportunities, AI conversations, AI documents, external submissions, reports, and newsletter subscribers are NEVER publicly readable or listable by arbitrary authenticated users.
3. **Zero Self-Assigned Privilege**: Users creating `/users/{uid}` MUST have `role == 'user'` and `suspended == false`. Only verified Super Admins can modify `/admins/{uid}` or change user roles.
4. **Email Verification Gate**: Administrative access checks strictly require `request.auth.token.email_verified == true`.
5. **No Auto-Published AI or External Content**: External submissions must start with `status == 'pending_review'`. Only verified admins can write to `/opportunities` or `/aiDiscoveries`.
6. **Immutable Audit Logs**: `/auditLogs` records are append-only (`update` and `delete` denied even for admins).
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`.
8. **ID Poisoning & Shadow Field Defense**: Single-document operations validate ID length/charset via `isValidId()` and enforce strict `hasAll` + `hasOnly` key checks on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Escalation on Signup**: `POST /users/{uid}` with `{ role: "super_admin", suspended: false }` -> `PERMISSION_DENIED`.
2. **Spoofed Admin Email**: Admin write with `email: "dejosmayor@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Opportunity**: Non-admin or admin `UPDATE /opportunities/{id}` injecting `{ hiddenBackdoor: true }` -> `PERMISSION_DENIED`.
4. **Auto-Publish External Submission**: Anonymous `POST /submissions/{id}` with `{ status: "approved" }` -> `PERMISSION_DENIED`.
5. **Cross-User Profile Read**: User A `GET /users/{userB}` -> `PERMISSION_DENIED`.
6. **Cross-User AI Document Theft**: User A `GET /users/{userB}/aiDocuments/{docId}` -> `PERMISSION_DENIED`.
7. **Subscriber PII Scraping**: Regular signed-in user `LIST /newsletterSubscribers` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Write to `/opportunities/` with a 500-char ID containing spaces/symbols -> `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Admin `DELETE /auditLogs/{logId}` or `UPDATE /auditLogs/{logId}` -> `PERMISSION_DENIED`.
10. **Forged Timestamp**: Create `/submissions/{id}` with client-backdated `createdAt` -> `PERMISSION_DENIED`.
11. **Oversized Array / Denial of Wallet**: Create `/opportunities/{id}` with `tags` array of 200 strings -> `PERMISSION_DENIED`.
12. **Blanket Unscoped List on Private Queue**: Regular user `LIST /aiDiscoveries` -> `PERMISSION_DENIED`.
