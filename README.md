<img src="assets/icon.svg" width="64" height="64" alt="">

# Y4 Accounts

Y4 Accounts is an identity layer for your apps. It includes Better Auth email/password authentication, a personal account area, and an application dashboard backed by Drizzle and PostgreSQL.

## Run locally

```bash
bun install
cp .env.example .env.local
bun run dev
```

The root route redirects to `/login`. The main product routes are `/account`, `/dashboard`, `/admin`, and `/docs`.

Set `DATABASE_URL` to your PostgreSQL connection string. The `dev` and `start` scripts run the checked-in migration before launching Next.js. `drizzle-kit generate` and `drizzle-kit migrate` are available for managed schema migrations.

```bash
bun run db:generate
bun run db:migrate
```
