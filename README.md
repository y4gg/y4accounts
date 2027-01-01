<img src="app/icon.svg" width="64" height="64" alt="">

# Y4 Accounts

Y4 Accounts is the central sign-in and registration service for Y4 apps. It provides single sign-on through OpenID Connect, with Better Auth, Drizzle, and PostgreSQL.

## Run locally

Use the Bun version pinned in `package.json`. The project's `bun run` scripts use Bun as the runtime for Next.js and Drizzle Kit.

```bash
bun install
cp .env.example .env.local
bun run dev
```

The entry page shows the sign-in form to guests and sends signed-in users to `/account` or `/admin` based on their role. The personal account page is available to all signed-in users. The admin dashboard and application management (`/admin/applications`) require the Better Auth `admin` role.

Set `DATABASE_URL` to your PostgreSQL connection string. The `dev` and `start` scripts run the checked-in migration before launching Next.js. `drizzle-kit generate` and `drizzle-kit migrate` are available for managed schema migrations.

```bash
bun run db:generate
bun run db:migrate
```

## Account email

Set `RESEND_API_KEY` to a Resend sending API key and `RESEND_FROM_EMAIL` to a sender on a domain verified in Resend, such as `Y4 Accounts <accounts@example.com>`. Disable click tracking on the sender domain so sign-in and reset links go directly to Y4 Accounts. Local development with an empty API key prints emails to the development console.

[`lib/email-template.ts`](lib/email-template.ts) lays out every email like the sign-in pages. Emails load their logo and font from `/email/` on the `BETTER_AUTH_URL` origin, so keep the files in `public/email` at the same paths for messages that were already delivered.

Existing accounts can sign in with a six-digit email code or a one-time email link. Both expire after five minutes and require an authenticator or recovery code when two-factor authentication is enabled. Users who registered with a password can verify their address from the sign-up email or Account settings. Better Auth revokes credentials and sessions associated with an unverified account when its mailbox owner first signs in by email. Verify your address from Account settings first to keep your existing sign-in methods.

Password reset links expire after 30 minutes. Successful resets sign out the account’s existing Y4 Accounts sessions. Y4 Accounts also emails users when an administrator requires two-factor authentication, bans their account, or lifts an active ban.

Sign-up, sign-in codes and links, password reset requests, and email verification resends share a limit of 10 requests per IP address per minute and five requests per recipient per 15 minutes. Password sign-in, code and link redemption, password resets, authenticator checks, and passkey sign-in have separate per-IP limits. PostgreSQL shares these limits across app instances. Limited requests return HTTP `429` with a `Retry-After` header in seconds.

## Usernames

Choose a username when registering with email. Accounts created through a sign-in provider and existing accounts without a username receive a random username. Usernames are unique regardless of case, are saved in lowercase, and can contain 3–30 letters, numbers, underscores, or periods. Use your username or email address to sign in with a password. Email codes, sign-in links, and password resets use your email address.

Change your username in Account settings. Administrators can edit usernames and lock username editing from the Users dashboard.

## Assign the first admin

After applying the migrations, use a trusted PostgreSQL connection to assign the `admin` role to an existing account. Replace the example email with the account you intend to promote.

```sql
UPDATE "user" SET "role" = 'admin' WHERE "email" = 'admin@example.com';
```

Existing accounts and new signups receive the `user` role by default. Open **Users** in the admin dashboard (`/admin/users`) to find accounts, update profiles, assign roles, lock profile editing, require two-factor authentication, revoke sessions, or apply and lift bans. Another administrator can manage your own account access.

Requiring two-factor authentication ends the user's existing sessions. At the next sign-in, the user must set up an authenticator app or verify with an authenticator or recovery code before accessing Y4 Accounts or completing a connected app's sign-in. Bans and session revocation invalidate Y4 Accounts sessions and provider-held tokens. Connected apps manage the sessions they have already established.

## Connect a Y4 app

1. Sign in as an admin at `/admin/applications` and add your app. Enter one callback URL or pattern per line. Register only first-party apps you control.
2. Copy the client ID and the one-time client secret to your app's server environment. Registrations from before OpenID Connect appear inactive and need fresh credentials and callback URLs.
3. Configure your framework's OpenID Connect client with the settings below. Route your app's sign-in and sign-up entry points through the provider. A new user can create a Y4 account on the provider's sign-in screen and return to your app.

New apps ask users to approve the information they request and remember that approval for later sign-ins. Select **Skip consent screen** when adding or editing an app to let signed-in users continue directly to it. An explicit OIDC `prompt=consent` request still displays the screen.

| Setting | Value |
| --- | --- |
| Issuer | `https://account.y4.gg` |
| Discovery | `https://account.y4.gg/.well-known/openid-configuration` |
| Flow | Authorization Code with PKCE (`S256`) |
| Client authentication | `client_secret_basic` (default) or `client_secret_post`, as selected on the registration |
| Scopes | `openid profile email` |

Select `client_secret_post` under **Token endpoint authentication** for clients that send their credentials in the token request body, such as Home Assistant's OpenID Connect/SSO integration. Admins can update an existing registration under **Applications → Edit application** using the same client ID and secret.

To replace a client secret, open the registration's actions menu and select **Rotate client secret**. Admins can rotate secrets in **Applications**, and developers can rotate secrets for their own registrations in **Developer**. The old secret stops working immediately. Copy the new secret when it appears and update your app's server environment.

Let your OIDC library generate and validate `state` and `nonce` and verify the ID token using the discovered signing keys. Use the issuer (`iss`) and subject (`sub`) together to identify the Y4 user. Fetch profile and email fields from the discovered UserInfo endpoint and check `email_verified` before using email as proof of ownership. For apps with existing users, link a Y4 identity only after verifying control of the existing app account. Each app creates its own session and manages its own roles and permissions.

UserInfo includes `preferred_username` when the user grants the `profile` scope or approves that individual claim. Usernames can change.

`https://*.preview.example.com/auth/callback` matches one subdomain label under `preview.example.com`. `https://preview-*.example.com/auth/callback` matches a single label that starts with `preview-`, such as `preview-42.example.com`. `https://app.example.com/auth/*` matches paths starting with `/auth/`. You can combine both forms. The scheme, port, and query string match the registered pattern.

To develop locally, use your local `BETTER_AUTH_URL` as the issuer. An HTTP loopback issuer accepts HTTP loopback callbacks on a registered port. Deployed HTTPS issuers require HTTPS callbacks.

### Restrict sign-in to an internal app

In **Admin → Applications**, add an app or choose **Edit application**. Under **Who can sign in**, choose **Restricted to listed accounts**. Enter up to 500 email addresses or Y4 usernames, one per line, and save. Existing apps and new registrations default to **Anyone with a Y4 account**.

- An account can sign in if its verified email or its username matches. Include your own account if you need access. Administrators follow the same rules.
- You can list an email before its owner registers. Usernames such as `@alex` must already exist. A username grant stops matching when the account changes its name and never transfers to another account that claims it.
- Y4 Accounts enforces the list even when the app skips consent or the user has already granted it. Removing access blocks new sign-ins, pending code exchanges, UserInfo and token introspection. To end an existing session inside the connected app, revoke it there.

## Deploy with Dokploy

Select the Dockerfile build type, use the repository root as the build context, and route traffic to container port `3000`. The image runs `bun run start`, which applies the checked-in PostgreSQL migrations before starting Next.js.

Keep the app reachable through its reverse proxy. The app reads `X-Forwarded-For` by default. Configure the proxy to replace any client-supplied value, or set `BETTER_AUTH_IP_HEADER` to a single-value client IP header that the proxy sets. For a forwarded chain, set `BETTER_AUTH_TRUSTED_PROXIES` to the comma-separated IP addresses or CIDR ranges of your trusted proxies. Requests without a resolvable IP share a bucket.

Pass streamed responses through the proxy as they arrive so the browser can show the page while account data loads. The app sends `X-Accel-Buffering: no` for proxies such as nginx that honor it.

Set `DATABASE_URL`, `BETTER_AUTH_URL=https://account.y4.gg`, and `BETTER_AUTH_SECRET` in the application's runtime environment. Generate a stable secret with `openssl rand -hex 32` for a new deployment. Keep the existing production secret across deployments so current sessions and signing keys remain usable. Deploy this migration with the new app version because it replaces the legacy application table. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for email delivery. See [`.env.example`](.env.example) for the variable names and formats.

## GitHub, Google, and Discord sign-in

Create an OAuth app with each provider you want to enable. Use the `BETTER_AUTH_URL` origin for its callback URL and set both credentials in the runtime environment.

| Provider | Runtime variables | Callback URL path |
| --- | --- | --- |
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | `/api/auth/callback/github` |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `/api/auth/callback/google` |
| Discord | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | `/api/auth/callback/discord` |

Providers appear on the sign-in and registration pages once both credentials are set. Existing users can connect providers with the same verified email address from Account settings. Passkeys and authenticator-based two-factor authentication are available from Account settings.
