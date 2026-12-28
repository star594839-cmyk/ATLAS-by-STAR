# ATLAS by STAR — Firestore Security Specification

## 1. Data Invariants
1. All private PII (`email` in `/users/{userId}` and `/welcomeLogs/{logId}`) is strictly readable and writable only by the authenticated owner (`request.auth.uid == ownerId`).
2. Public directory and chat collections (`/organizations`, `/opportunities`, `/collaborations`, `/events`, `/chatPosts`) contain zero PII and require `visibility == 'public'` on every document and list rule.
3. Every write requires a verified Firebase Auth user (`request.auth != null && request.auth.token.email_verified == true`), matching `ownerId == request.auth.uid`, valid document ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and server timestamps (`request.time`).
4. `likesCount` and `repostsCount` on `/chatPosts/{postId}` start at `0` on creation and can only increment/decrement by `1` atomically alongside the caller's `/users/{uid}/chatReactions/{postId}` document verified via `getAfter(...)`.
5. Threaded chat replies (`parentId != null`) must reference an existing parent document in `/chatPosts/{parentId}`.
6. Only document owners can edit or delete their own records (`existing().ownerId == request.auth.uid`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Organization Create**: Create `/organizations/org1` with `request.auth == null`.
2. **Email Spoofing on Profile Create**: Create `/users/u1` with `email: "other@example.com"` when `request.auth.token.email` is `"u1@example.com"`.
3. **Unverified Token Write**: Create `/chatPosts/p1` with `request.auth.token.email_verified == false`.
4. **Cross-User PII Read**: Read `/users/u2` while signed in as `u1`.
5. **Shadow Ghost Field Injection**: Create `/organizations/org2` with extra field `isVerified: true`.
6. **Owner Impersonation**: Create `/opportunities/opp1` with `ownerId: "victimUid"` while signed in as `attackerUid`.
7. **ID Poisoning**: Create `/events/<150-char invalid id$%>`.
8. **Out-of-Bounds Coordinates**: Create `/organizations/org3` with `lat: 99, lon: -12`.
9. **Spoofed Like Count on Create**: Create `/chatPosts/p2` with `likesCount: 999`.
10. **Non-Atomic Counter Tampering**: Update `/chatPosts/p1` setting `likesCount: likesCount + 5` without updating `/users/{uid}/chatReactions/p1`.
11. **Cross-User Delete**: Delete `/collaborations/col1` owned by `u1` while signed in as `u2`.
12. **Client-Forged Timestamp**: Create `/events/evt1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
