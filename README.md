<img src="assets/icon.svg" width="64" height="64" alt="">

# Y4 Accounts

Y4 Accounts is an identity layer for your apps. It includes email/password, passkey, and OAuth sign-in, a personal account area, and an application dashboard backed by Drizzle and PostgreSQL.

## Run locally

Use the Bun version pinned in `package.json`. The project's `bun run` scripts use Bun as the runtime for Next.js and Drizzle Kit.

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

## Deploy with Dokploy

Select the Dockerfile build type, use the repository root as the build context, and route traffic to container port `3000`. The image runs `bun run start`, which applies the checked-in PostgreSQL migrations before starting Next.js.

Set `DATABASE_URL`, `BETTER_AUTH_URL`, and `BETTER_AUTH_SECRET` in the application's runtime environment. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for email delivery. See [`.env.example`](.env.example) for the variable names and formats.

Set `BETTER_AUTH_URL` to the public HTTPS origin for passkeys. Local development supports `http://localhost:3000`. Passkeys are tied to the hostname where they were created.

## GitHub, Google, and Discord sign-in

Create an OAuth app with each provider you want to enable. Use the `BETTER_AUTH_URL` origin for its callback URL and set both credentials in the runtime environment.

| Provider | Runtime variables | Callback URL path |
| --- | --- | --- |
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | `/api/auth/callback/github` |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `/api/auth/callback/google` |
| Discord | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | `/api/auth/callback/discord` |

For example, Google uses `http://localhost:3000/api/auth/callback/google` in local development. Providers appear on the sign-in and registration pages once both credentials are set. Existing users can connect providers with the same verified email address from Account settings.
