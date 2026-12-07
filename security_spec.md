# Security Specification & Payload-First TDD (`Question Paper Maker`)

## 1. Data Invariants
1. **Strict Ownership & Master Gate**: Every document under `/users/{userId}/private/{docId}`, `/users/{userId}/papers/{paperId}`, and `/users/{userId}/questions/{questionId}` requires the parent `/users/{userId}` document to exist (`exists(...)`), and `ownerId` MUST strictly match `userId` and `request.auth.uid` (unless `isAdmin()`).
2. **PII Isolation**: Email, phone, address, teacherName, and Android FCM token are stored exclusively in `/users/{userId}/private/school_profile` and are strictly unreadable by any user other than `isOwner(userId)` or `isAdmin()`.
3. **RBAC Privilege Protection**: Regular users can ONLY register with `role == 'teacher'` and can NEVER escalate `role` to `'admin'` or write to `/admins/{userId}` or `/appConfig/{configId}`. Bootstrapped admin (`im6291436@gmail.com`) MUST also pass `request.auth.token.email_verified == true`.
4. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on creation and can NEVER change on update. `updatedAt` must equal `request.time` on creation and update. `ownerId` and `uid` are immortal after creation.
5. **Verified Users & Bounded Payloads**: All writes require `request.auth.token.email_verified == true`, valid regex IDs (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), strict key allowlists (`hasAll` + `hasOnly`), explicit `.size()` checks on every string/array, and zero ghost fields.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST Return `PERMISSION_DENIED`)
1. **Self-Admin Escalation on Create (`/users/{uid}`)**: `{ uid: uid, displayName: "Hacker", role: "admin", language: "bn", platform: "web", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }`
2. **Role Escalation on Update (`/users/{uid}`)**: `{ role: "admin", updatedAt: serverTimestamp() }`
3. **Shadow/Ghost Field Injection (`/users/{uid}/papers/{id}`)**: Valid paper payload plus extra ghost key `{ isPremiumUnlocked: true }`
4. **Cross-User PII Read (`/users/{victimUid}/private/school_profile`)**: Authenticated non-admin user attempts `get` on another teacher's private profile
5. **Cross-User Paper Spoofing (`/users/{victimUid}/papers/{id}`)**: Attacker tries to create a paper with `ownerId: attackerUid` under victim's path
6. **Unverified Admin Email Spoof (`/appConfig/global`)**: User with `email: "im6291436@gmail.com"` and `email_verified: false` tries to update global config
7. **ID Poisoning Attack (`/users/{uid}/papers/../../admins/hacker`)**: Document ID failing `^[a-zA-Z0-9_\-]+$` or > 128 chars
8. **Backdated Timestamp Attack (`/users/{uid}/questions/{id}`)**: Setting `createdAt` to client timestamp `new Date('2020-01-01')` instead of `request.time`
9. **Immutable Field Tampering (`/users/{uid}/papers/{id}`)**: Modifying `createdAt` or `ownerId` during an update
10. **Oversized String DoW Attack (`/users/{uid}/questions/{id}`)**: Submitting `text` of length 5000 chars (> 3000 max)
11. **Unbounded Array Attack (`/users/{uid}/questions/{id}`)**: Submitting `options` array with 50 items (> 8 max) or non-string first element `[123]`
12. **Blanket Collection Scrape (`/crashLogs`)**: Non-admin user tries to `list` all `/crashLogs` without scoping `where('userId', '==', auth.uid)`
