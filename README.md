<img src="assets/icon.svg" width="64" height="64" alt="">

# Y4 Accounts

Y4 Accounts is the central sign-in and registration service for Y4 apps. It provides single sign-on through OpenID Connect and optional SAML 2.0, with Better Auth, Drizzle, and PostgreSQL.

## Run locally

Use the Bun version pinned in `package.json`. The project's `bun run` scripts use Bun as the runtime for Next.js and Drizzle Kit.

```bash
bun install
cp .env.example .env.local
bun run dev
```

The entry page sends guests to `/login`, regular users to `/account`, and admins to `/admin`. The personal account page is available to all signed-in users. The admin dashboard and application management (`/admin/applications`) require the Better Auth `admin` role.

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

## Connect a Y4 app

1. Sign in as an admin at `/admin/applications` and add your app. Enter its exact callback URLs, including separate URLs for each environment you want to use. Register only first-party apps you control. The provider can reuse the user's Y4 session and return directly to these apps.
2. Copy the client ID and the one-time client secret to your app's server environment. If you lose the secret, create a replacement registration, switch the app to it, then remove the old registration. Registrations from before OpenID Connect appear inactive and need fresh credentials and callback URLs.
3. Configure your framework's OpenID Connect client with the settings below. Route your app's sign-in and sign-up entry points through the provider. A new user can create a Y4 account on the provider's sign-in screen and return to your app.

| Setting | Value |
| --- | --- |
| Issuer | `https://account.y4.gg` |
| Discovery | `https://account.y4.gg/.well-known/openid-configuration` |
| Flow | Authorization Code with PKCE (`S256`) |
| Client authentication | `client_secret_basic` |
| Scopes | `openid profile email` |

Let your OIDC library generate and validate `state` and `nonce` and verify the ID token using the discovered signing keys. Use the issuer (`iss`) and subject (`sub`) together to identify the Y4 user. Fetch profile and email fields from the discovered UserInfo endpoint and check `email_verified` before using email as proof of ownership. For apps with existing users, link a Y4 identity only after verifying control of the existing app account. Each app creates its own session and manages its own roles and permissions.

To develop locally, use your local `BETTER_AUTH_URL` as the issuer. An HTTP loopback issuer accepts exact HTTP loopback callbacks. Deployed HTTPS issuers require HTTPS callbacks.

## Use Y4 Accounts as a SAML identity provider

Y4 Accounts can issue SAML 2.0 assertions to one configured service provider, such as a Notion workspace. The integration is opt-in and uses the community `better-auth-saml-idp` Better Auth plugin. Better Auth’s official `@better-auth/sso` plugin accepts SAML providers for an application, while this plugin provides the identity-provider role required by Notion.

Generate an RSA key pair and certificate with the plugin CLI. Keep the private key in the deployment secret store.

```bash
npx better-auth-saml-idp keygen --cert-out saml-idp.crt --key-out saml-idp.key
```

Set these variables in the Y4 Accounts runtime environment. `SAML_SP_ACS_URLS` accepts one exact Assertion Consumer Service URL per line. The entity ID and ACS URL come from the service provider’s SAML setup screen or metadata.

```bash
SAML_IDP_PRIVATE_KEY="<contents of saml-idp.key>"
SAML_IDP_CERTIFICATE="<contents of saml-idp.crt>"
SAML_SP_ENTITY_ID="<service provider entity ID>"
SAML_SP_ACS_URLS="<service provider ACS URL>"
SAML_SP_ID=notion
SAML_IDP_EMAIL_DOMAIN=y4.gg
```

Run the checked-in migration, then give the service provider these IdP values. The default entity ID is `https://account.y4.gg/api/auth/saml2/idp`, the metadata URL is `https://account.y4.gg/api/auth/saml2/idp/metadata`, and the SSO URL is `https://account.y4.gg/api/auth/saml2/idp/sso`. Users must have a verified email address ending in `@y4.gg`.

```bash
bun run db:migrate
```

The provider’s metadata URL can be used when it supports metadata import. Otherwise enter the entity ID, SSO URL, and signing certificate from the metadata document manually. Notion also requires ownership verification for `y4.gg` and the domain to be assigned to its SAML configuration. SAML SSO is available on Business and Enterprise workspaces. [Notion SAML SSO configuration](https://www.notion.com/help/saml-sso-configuration)

## Deploy with Dokploy

Select the Dockerfile build type, use the repository root as the build context, and route traffic to container port `3000`. The image runs `bun run start`, which applies the checked-in PostgreSQL migrations before starting Next.js.

Set `DATABASE_URL`, `BETTER_AUTH_URL=https://account.y4.gg`, and `BETTER_AUTH_SECRET` in the application's runtime environment. Generate a stable secret with `openssl rand -hex 32` for a new deployment. Keep the existing production secret across deployments so current sessions and signing keys remain usable. Deploy this migration with the new app version because it replaces the legacy application table. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for email delivery. See [`.env.example`](.env.example) for the variable names and formats.

## GitHub, Google, and Discord sign-in

Create an OAuth app with each provider you want to enable. Use the `BETTER_AUTH_URL` origin for its callback URL and set both credentials in the runtime environment.

| Provider | Runtime variables | Callback URL path |
| --- | --- | --- |
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | `/api/auth/callback/github` |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `/api/auth/callback/google` |
| Discord | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | `/api/auth/callback/discord` |

Providers appear on the sign-in and registration pages once both credentials are set. Existing users can connect providers with the same verified email address from Account settings. Passkeys and authenticator-based two-factor authentication are available from Account settings.
