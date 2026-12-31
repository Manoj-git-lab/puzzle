# RouteRiddle Firestore Security Spec

## Data Invariants
1. **No passwords or secrets** are ever stored in Firestore or browser storage.
2. **PII isolation**: `email` lives strictly inside `/users/{userId}` and is readable/writable only by `request.auth.uid == userId`. `/leaderboard/{userId}` contains zero email or private contact fields.
3. **Owner-only writes & verified identity**: Users can create/update only their own `/users/{userId}` and `/leaderboard/{userId}` documents, with `request.auth.token.email_verified == true`.
4. **No cross-user tampering or ID poisoning**: Document IDs must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars. `uid` inside the payload must equal `request.auth.uid` and remain immutable.
5. **Bounded numbers & schema**: `totalPoints`, `weeklyPoints`, and `monthlyPoints` are capped to `<= 60000`, `completedLevels <= 20`, `totalStars <= 60`, `unlockedLevelNumbers.size() <= 25`, `progressMap.size() <= 25`.
6. **Temporal integrity**: `createdAt` and `updatedAt` must equal `request.time`.
7. **Server-side route checking**: The app submits every route (including guest-to-account migrations) to `POST /api/verify-routes` with a Firebase ID token verified via `firebase-admin/auth` `verifyIdToken()` so routes and scores are recalculated on the server.
8. **Strict query rules**: `/users` cannot be listed. `/leaderboard` only permits listing valid non-PII score docs where `resource.data.totalPoints is int && resource.data.totalPoints >= 0`.

## Dirty Dozen Adversarial Payloads (all must be DENIED)
1. Unauthenticated read of `/users/alice`.
2. Authenticated user `bob` reading `/users/alice` (PII leak).
3. Authenticated user `bob` listing `/users` collection.
4. User `alice` creating `/users/alice` with `uid: "bob"` (identity spoofing).
5. User `alice` creating `/users/alice` with shadow field `isAdmin: true`.
6. User `alice` creating `/users/alice` with `email_verified: false`.
7. User `alice` creating `/leaderboard/alice` with `email: "alice@example.com"` (PII leak into public leaderboard).
8. User `alice` creating `/leaderboard/bob` (overwriting another player's ranking).
9. User `alice` updating `/leaderboard/alice` with `totalPoints: 9999999` (score overflow).
10. User `alice` updating `/users/alice` while mutating `createdAt` or `uid` (immutable field violation).
11. User `alice` creating `/users/alice` with a 300-char `username` or 100-item `unlockedLevelNumbers` array (DoW).
12. User `alice` creating `/users/bad$id/extra` or injecting a 200-char invalid document ID.
