# Deploy To Vercel

## 1. Prereqs

- Repo pushed to GitHub/GitLab/Bitbucket
- Hosted PostgreSQL database (Neon, Supabase, Railway, Vercel Postgres, etc.)
- Vercel account + project

## 2. Import Project

1. In Vercel: `Add New -> Project`
2. Import this repository
3. Keep framework as `Next.js`
4. Keep root directory as repository root

`vercel.json` already sets:

- install command: `pnpm install --frozen-lockfile`
- build command: `pnpm prisma generate && pnpm build`

## 3. Environment Variables

Set these in Vercel for **Production** and **Preview**:

- `DATABASE_URL`
  - Example format: `postgresql://USER:PASSWORD@HOST:PORT/DB?schema=public`
- `AUTH_SECRET`
  - Generate with:
    ```bash
    openssl rand -base64 32
    ```
- `NEXTAUTH_URL`
  - Production domain, e.g. `https://your-app.vercel.app`
- `RESEND_API_KEY` (optional, for invite emails)
- `EMAIL_FROM` (optional, for invite emails; e.g. `Dart Scorer <noreply@yourdomain.com>`)

Optional for local parity only (not required by deployed app):

- `REDIS_URL`

## 4. Run Prisma Migrations (Required)

This project uses Prisma schema migrations. Apply them to production DB:

```bash
pnpm prisma migrate deploy
```

You can run this:

- manually from your machine (with prod `DATABASE_URL`)
- in CI before/after deploy

## 5. Optional Seed

If you want demo users/data in production:

```bash
pnpm db:seed
```

Only run seed intentionally.

## 6. Domain

If using custom domain:

1. Add domain in Vercel project settings
2. Update `NEXTAUTH_URL` to custom domain
3. Redeploy

## 7. Post-Deploy Smoke Test

1. Open app
2. Sign up user
3. Sign in
4. Create game
5. Enter throws in live scoring
6. Finish game and verify `New game` CTA appears

## 8. Troubleshooting

- `PrismaClientInitializationError`:
  - Check `DATABASE_URL` correctness and SSL requirements.
- Auth callbacks/session issues:
  - Check `AUTH_SECRET` and `NEXTAUTH_URL`.
- Build fails at Prisma step:
  - Ensure `pnpm prisma generate` runs in build (already configured in `vercel.json`).
