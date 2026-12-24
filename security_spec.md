# SinarPagi Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Only Workspace Isolation**: Every `/users/{userId}` document can ONLY be read (`get`), created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and whose `ownerId == request.auth.uid`. Blanket `list` queries on `/users` are strictly forbidden (`allow list: if false`).
2. **Verified Identity Mandate**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can NEVER be mutated after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Family Room Membership & Bounds**: `/families/{familyId}` restricts `memberUids` to at most 6 UIDs and `tasks` to at most 30 entries. Only members (`request.auth.uid in existing().memberUids`) can read or update tasks. Joining a room requires matching `existing().joinCode` and adding only `request.auth.uid` to `memberUids`.
5. **No Shadow Fields**: Strict `hasAll` and `hasOnly` on create, and explicit `affectedKeys().hasOnly(...)` action branches on update.
6. **ID Poisoning & Payload Size Guards**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/list has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated Workspace Read**: `get /users/uid1` with `auth == null`.
2. **Unverified Email Write**: `create /users/uid1` with `auth.token.email_verified == false`.
3. **Cross-User Workspace Snooping**: `get /users/uid2` as `uid1`.
4. **Users Collection Scraping**: `list /users` as `uid1`.
5. **Identity Spoofing on Create**: `create /users/uid1` with `ownerId: "uid2"`.
6. **Shadow Field Injection**: `update /users/uid1` adding `isAdmin: true`.
7. **Timestamp Forgery**: `create /users/uid1` with client-supplied past timestamp instead of `request.time`.
8. **Invalid Enum Injection**: `update /users/uid1` setting `planTier: "enterprise_hack"` or `preferredModel: "gpt-99"`.
9. **ID Poisoning**: `create /families/../../../../etc` or 500-char document ID.
10. **Unauthorized Family Read**: `get /families/fam1` as `uid_outsider` not in `memberUids`.
11. **Family Member Overflow (Denial of Wallet)**: `update /families/fam1` pushing 7th UID into `memberUids`.
12. **Privilege Escalation in Family Room**: Member (`uid2`, non-owner) attempting to mutate `ownerId` or `familyName` or `joinCode`.
