<img src="assets/icon.svg" width="64" height="64" alt="">

# Y4 Accounts

Y4 Accounts is an identity layer for your apps. It includes Better Auth email/password authentication, a personal account area, and an application dashboard backed by Drizzle and SQLite.

## Run locally

```bash
bun install
cp .env.example .env.local
bun run dev
```

The root route redirects to `/login`. The main product routes are `/account`, `/dashboard`, `/admin`, and `/docs`.

Application records are stored in `.data/y4accounts.sqlite`. Bun uses `bun:sqlite` at runtime. The Node-compatible SQLite adapter is available for Next's build and start processes.
