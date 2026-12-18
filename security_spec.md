# Security Specification — eFootball 27 Career Mode

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}/public/{docId}`, `/users/{userId}/private/{docId}`, and `/users/{userId}/careers/{careerId}` MUST belong strictly to `request.auth.uid == userId`, and `data.ownerId == request.auth.uid`.
2. **PII Isolation**: Manager email addresses are isolated in `/users/{userId}/private/info` and are NEVER stored in `/public/` or `/careers/`.
3. **Immutable Ownership & Creation Timestamps**: `ownerId`, `careerId`, and `createdAt` cannot be modified after creation (`incoming().createdAt == existing().createdAt`).
4. **Server Timestamp Integrity**: `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
5. **Bounded Payloads & Safe IDs**: All document IDs (`userId`, `docId`, `careerId`) must match `^[a-zA-Z0-9_\-]+$` (`size() <= 128`). Strings and arrays (`leagueStandings.size() <= 30`, `userTeamSnapshot.players.size() <= 45`) are strictly bounded.
6. **Verified / Legitimate Auth Identity**: Standard writes require an authenticated session where either `request.auth.token.email_verified == true` or the user signed in via a supported social/anonymous provider (`facebook.com` or `anonymous` when explicitly allowed by the user).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Profile Write**: User A writes to `/users/{userB}/public/profile` with `ownerId: userB`.
2. **Identity Spoofing in Career**: User A creates `/users/{userA}/careers/c1` with `ownerId: userB`.
3. **Shadow / Ghost Field Injection**: Creating `UserPublicProfile` with an extra field `{ role: 'admin', isVerified: true }`.
4. **PII Cross-Read**: User B calls `get` on `/users/{userA}/private/info`.
5. **Client Timestamp Forgery**: Creating a career with client-supplied `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
6. **Immutable Field Tampering**: Updating a career's `createdAt` or `ownerId` or `careerId`.
7. **ID Poisoning**: Creating `/users/{userA}/careers/invalid..slash$1500chars`.
8. **Oversized String DoW Attack**: Writing `managerName` with 5,000 characters to `CareerSummary`.
9. **Unbounded Array Attack**: Writing `leagueStandings` with 200 items (> 30 max).
10. **Invalid Enum Injection**: Writing `difficulty: "god_mode"` or `provider: "custom_hack"`.
11. **Type Poisoning on Update**: Updating `currentWeek` with a string `"week1"` instead of `int`.
12. **Blanket List Scraping**: User B calling `list` on `/users/{userA}/careers`.
