# MetaFace — Design Decisions (lite version)

Short notes on non-obvious choices. This is the pared-down mini-project build.

## Stack trimming

Removed from the original spec to keep the project easy to work on:

- **Postgres + Docker** → **SQLite**. One file, no containers, no connection strings.
- **NextAuth.js** → **HMAC-signed cookie** (see `lib/session.ts`). ~30 lines, no adapter config.
- **shadcn/ui + Radix** → plain Tailwind + native form elements.
- **Cloudinary** → local `public/uploads/`.
- **face-api.js** → nothing. Client-side face validation is deferred.
- **HuggingFace / FastAPI scorer** → mock scorer that hashes bytes.
- **Zod for everything** → zod only where user input hits the server.
- **Playwright, upstash ratelimit, next-auth adapter, recharts** → removed.

Total runtime deps: `@prisma/client`, `bcryptjs`, `next`, `react`, `react-dom`, `zod`.

## Auth

Session is a single cookie: `userId.issuedAt.hmac`. Verified with `crypto.timingSafeEqual`. No refresh flow; 30-day cookie lifetime. If the secret rotates, everyone gets logged out — acceptable for a mini project.

Server actions handle register/login/logout. No client-side fetch code for auth.

## Randomization

Kept the round-robin + repair-pass queue builder from the first checkpoint. It's the one genuinely interesting piece and the 1000-run test is the only real correctness guard in the project.

- Seeded by `userId` so resume is deterministic.
- Gender-filtered at query time (non-OTHER users see only matching celebrities; OTHER sees everything).
- Load-balanced by preferring images with fewer existing ratings.

See `lib/randomization.ts` and the test.

## Save & resume

`RatingSession` stores the full queue (JSON string) and `currentIndex`. Every submit is a Prisma `$transaction` that inserts the rating and bumps the index together — no double-submit risk from double-clicks.

## Data model note

SQLite has no enums or native JSON, so `role`, `gender`, `status` are plain strings, and `queue`, `qualityChecks`, `subScores` are `String` holding JSON. Swapping to Postgres later means flipping those back to enums/Json — the app code already handles both shapes.

## Beauty scorer

Deterministic hash-based mock (55–90 range with ±10% sub-score jitter). Purely so the predictor flow works end-to-end with zero setup. Replace `scoreImage` in `lib/beauty-model.ts` when wiring up a real model.

Privacy: if the consent checkbox is unticked, `Prediction.imageUrl` is null and no file is written. Strictest interpretation of the ≤24h retention spec.

## Admin

- First user created by the seed script is `ADMIN`.
- No UI for role promotion — edit the DB directly if you need more admins.
- Bulk upload is deferred; single-image upload supports file OR URL (URL is handy for quick testing with picsum).

## Things I'd do next, in order

1. Face validation on the predictor (client-side `face-api.js`).
2. Delete-my-data endpoint.
3. Real scorer (HF Inference API is easiest).
4. Admin per-celebrity analytics page.
5. Move to Postgres when data volume matters.
