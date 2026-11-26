<img src="assets/icon.svg" width="64" height="64" alt="">

# Y4 Accounts

Y4 Accounts is an identity layer for your apps. It includes Better Auth email/password authentication, a personal account area, and an application dashboard backed by Drizzle and PostgreSQL.

## Run locally

Use the Bun version pinned in `package.json`. The project's `bun run` scripts use Bun as the runtime for Next.js and Drizzle Kit.

```bash
bun install
cp .env.example .env.local
bun run dev
```

The entry page sends guests to `/login`, regular users to `/account`, and admins to `/admin`. The personal account page is available to all signed-in users. The admin dashboard, application management (`/admin/applications`), and integration documentation (`/admin/docs`) require the Better Auth `admin` role.

Set `DATABASE_URL` to your PostgreSQL connection string. The `dev` and `start` scripts run the checked-in migration before launching Next.js. `drizzle-kit generate` and `drizzle-kit migrate` are available for managed schema migrations.

```bash
bun run db:generate
bun run db:migrate
```

## Assign the first admin

After applying the migrations, use a trusted PostgreSQL connection to assign the `admin` role to an existing account. Replace the example email with the account you intend to promote.

```sql
UPDATE "user" SET "role" = 'admin' WHERE "email" = 'admin@example.com';
```

Existing accounts and new signups receive the `user` role by default. An admin can assign roles to other accounts through Better Auth's `setRole` API.

## Deploy with Dokploy

Select the Dockerfile build type, use the repository root as the build context, and route traffic to container port `3000`. The image runs `bun run start`, which applies the checked-in PostgreSQL migrations before starting Next.js.

Set `DATABASE_URL`, `BETTER_AUTH_URL`, and `BETTER_AUTH_SECRET` in the application's runtime environment. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for email delivery. See [`.env.example`](.env.example) for the variable names and formats.
