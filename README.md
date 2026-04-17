# MetaFace (mini)

A tiny beauty-rating + prediction web app. Rate photos, see progress, get an (aggregate-based) score for your own face.

> Scores are subjective averages, not a measure of worth. Use responsibly.

## Stack

- Next.js 14 (App Router) + TypeScript
- SQLite + Prisma
- Plain Tailwind (no shadcn)
- Cookie-based session (HMAC-signed, no NextAuth)
- Mock beauty scorer (deterministic from image bytes)

No Docker, no Cloudinary, no face-api, no external services.

## Quick start

```bash
cp .env.example .env
npm install
npx prisma db push        # creates dev.db + applies schema
npm run db:seed           # creates admin + sample photos
npm run dev               # http://localhost:3000
```

Default admin login (from seed):

- email: `admin@metaface.local`
- password: `admin123`

Register a separate participant account to try the rating flow.

## What works

- Register / login / logout (password + cookie)
- Participant dashboard with progress + resume
- Rating screen: 4 sliders, comment, submit or skip; auto-advance; save-and-resume lands on the right image
- Gender-aware queue (male user → male celebrities etc.)
- Mock beauty predictor with consent checkbox and recent-predictions list
- Admin dashboard: stats + celebrity table
- Admin upload: file or URL
- CSV export (`/api/admin/export`)
- Unit tests for the randomization engine (`npm test`)

## What's intentionally NOT here

- Face validation (client-side or server-side)
- Bulk ZIP upload
- Real beauty model (mock only)
- Email / magic-link auth
- Rate limiting
- Playwright e2e
- Analytics charts
- Dark mode / keyboard shortcuts

Each is a small addition on top of the current scaffold.

## Layout

```
app/
  (auth)/login, register       # auth pages + server actions
  dashboard                    # participant home
  rate                         # rating screen
  predict                      # beauty predictor
  admin                        # admin home
  admin/upload                 # add image
  api/admin/export             # CSV download
lib/
  auth.ts, session.ts          # cookie session + helpers
  db.ts                        # Prisma singleton
  storage.ts                   # local file saves
  beauty-model.ts              # mock scorer
  randomization.ts             # queue builder (with repair pass)
  rating-session.ts            # ensure/resume a user's queue
prisma/
  schema.prisma, seed.ts
tests/unit/randomization.test.ts
```

## Scripts

| Command             | Purpose                                      |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Dev server                                   |
| `npm run build`     | Production build                             |
| `npm run typecheck` | `tsc --noEmit`                               |
| `npm test`          | Vitest (randomization engine)                |
| `npm run db:push`   | Apply schema to SQLite                       |
| `npm run db:seed`   | Create admin + sample data                   |
| `npm run db:reset`  | Wipe + re-seed                               |
| `npm run db:studio` | Prisma Studio                                |

## Extending

- Swap the scorer: replace `scoreImage` in `lib/beauty-model.ts` with a real model call.
- Swap storage to Cloudinary: replace `lib/storage.ts`.
- Add face validation: drop a `face-api.js` check in the client before submitting `/predict`.
- Move to Postgres: change `datasource db { provider = "postgresql" }` in the schema and update the JSON fields from `String` to `Json`.
# LookMax
