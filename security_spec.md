# AT TRADERS — Firestore Security Specification

## 1. Data Invariants
- Only verified admins (`affuuu221@gmail.com` with `email_verified == true`, or UID present in `/admins/{uid}`) may create, update, or delete `/products`, `/categories`, `/siteSettings`, or `/admins`.
- Public visitors may read `/products`, `/categories`, and `/siteSettings/main` (zero PII).
- Public visitors and customers may `create` `/enquiries/{enquiryId}` only with `status == 'new'`, `createdAt == request.time`, strict allowed keys, bounded strings, and bounded `items` array (`<= 50`).
- Customer enquiries contain PII (`customerName`, `customerPhone`, `customerEmail`, `message`) and are strictly restricted to `isAdmin()` for `get`, `list`, `update`, and `delete`.
- All document IDs are hardened with `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) on single-document operations.
- Every string and array field is bounded in length/size.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated product creation (`POST /products/p1`) → DENIED
2. Authenticated non-admin product deletion (`DELETE /products/horse-gram`) → DENIED
3. Spoofed admin email with `email_verified: false` updating `/siteSettings/main` → DENIED
4. Shadow field injection on enquiry create (`{ ..., isVerified: true }`) → DENIED
5. Enquiry created with pre-closed status (`{ ..., status: 'closed' }`) → DENIED
6. Enquiry created with forged timestamp (`createdAt: '2020-01-01'`) → DENIED
7. Unauthenticated or non-admin `list` on `/enquiries` → DENIED
8. Non-admin `get` on `/enquiries/enq1` (PII leak attempt) → DENIED
9. Oversized document ID (1,500 chars) on `/enquiries/{id}` → DENIED
10. Oversized `message` string (> 2,000 chars) on `/enquiries/enq1` → DENIED
11. Unbounded `items` array (> 50 entries) on `/enquiries/enq1` → DENIED
12. Non-admin self-promotion writing to `/admins/{theirUid}` → DENIED
