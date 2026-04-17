# MetaFace

A small beauty-rating + prediction web app with a classic/luxury theme. Rate photos, see progress, get an aggregate-based score for your own face.

> Scores are subjective averages, not a measure of worth. Use responsibly.

## Stack

- Next.js 14 (App Router) + TypeScript
- **Postgres** + Prisma
- **Vercel Blob** for image uploads (falls back to local disk in dev)
- Tailwind with a luxury palette + Cormorant Garamond / Inter
- Cookie-based session (HMAC-signed)
- Mock beauty scorer (deterministic from image bytes)
- `@imgly/background-removal` (client-side WASM)

## Local dev

```bash
cp .env.example .env
# set DATABASE_URL to any Postgres instance (local, Neon, Supabase, Railway…)
npm install
npx prisma db push
npm run db:seed
npm run dev          # http://localhost:3000
```

Default admin login: `admin@metaface.local` / `admin123`.

Without `BLOB_READ_WRITE_TOKEN`, uploads write to `public/uploads` — fine locally.

## Deploy to Vercel (free)

### 1. Create a free Postgres database

Sign up at [neon.tech](https://neon.tech), create a project, copy the **pooled**
connection string (the one with `-pooler` in the host). It looks like:

```
postgres://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require
```

### 2. Push your repo to GitHub

```bash
git init && git add . && git commit -m "init"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<you>/metaface.git
git push -u origin main
```

### 3. Import the repo into Vercel

- [vercel.com/new](https://vercel.com/new) → pick the repo → framework detects Next.js.
- **Environment variables** (add all of these under "Environment Variables"):

  | Key                     | Value                                               |
  | ----------------------- | --------------------------------------------------- |
  | `DATABASE_URL`          | Neon pooled URL from step 1                         |
  | `AUTH_SECRET`           | `openssl rand -hex 32`                              |
  | `SEED_ADMIN_EMAIL`      | your admin email                                    |
  | `SEED_ADMIN_PASSWORD`   | strong password (change after first login)          |

- Click **Deploy**. The build runs `prisma generate && next build`.

### 4. Enable Vercel Blob

In the deployed project → **Storage** tab → **Create Database** → **Blob**.
Vercel auto-injects `BLOB_READ_WRITE_TOKEN` into all environments. Redeploy
once so server functions pick it up.

### 5. Initialize the schema + seed

From your local machine, pointed at the production DB:

```bash
# Temporarily put the Neon URL into .env, then:
DATABASE_URL="<neon-pooled-url>" npx prisma db push
DATABASE_URL="<neon-pooled-url>" npm run db:seed
```

Or use the **Vercel CLI** to run these inside the project env:

```bash
npm i -g vercel
vercel link
vercel env pull .env.production
# then run the prisma commands with --env flag or export them
```

### 6. Log in and change the admin password

Visit your deployment → `/login` → sign in as admin → replace the seeded sample
images via **Admin → Celebrity → upload**. Uploads now go to Vercel Blob.

## Gotchas

- **Use the Neon *pooled* URL**, not the direct one — serverless functions open many short-lived connections. Direct URLs will exhaust the connection limit.
- **First-time background removal** downloads a ~40 MB WASM model in the browser; it's cached after that. The model never touches your server.
- **Image uploads are capped** at 12 MB (`next.config.mjs` → `serverActions.bodySizeLimit`). Raise if you need more.
- **Free tier limits**: Vercel Hobby has 100 GB bandwidth/mo; Neon free has 0.5 GB storage + auto-suspend; Blob free has 1 GB + 100k ops/mo. Plenty for a demo, not for traffic.

## Scripts

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Dev server                       |
| `npm run build`     | Production build                 |
| `npm run typecheck` | `tsc --noEmit`                   |
| `npm test`          | Vitest (randomization engine)    |
| `npm run db:push`   | Apply schema to Postgres         |
| `npm run db:seed`   | Create admin + sample data       |
| `npm run db:reset`  | Wipe + re-seed                   |
| `npm run db:studio` | Prisma Studio                    |

## Layout

```
app/
  (auth)/login, register       # auth pages + server actions
  dashboard                    # participant home
  rate                         # rating screen (single 0-10 slider)
  predict                      # beauty predictor with preview + descriptions
  admin                        # celebrity grid
  admin/celebrity/[id]         # 5-slot image manager
  admin/celebrity/new          # add celebrity
  admin/image-editor           # in-browser editor + bg remover
  api/admin/export             # CSV download
lib/
  auth.ts, session.ts          # cookie session
  db.ts                        # Prisma singleton
  storage.ts                   # Vercel Blob (prod) / local disk (dev)
  beauty-model.ts              # mock scorer
  randomization.ts             # deterministic queue builder
  rating-session.ts            # queue sync on admin changes
  batch.ts                     # batch-size cookie + 100-target counter
prisma/
  schema.prisma, seed.ts
```
