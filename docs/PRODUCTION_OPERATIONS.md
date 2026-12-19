# Production operations

## Runtime

- Use Node.js 24 LTS and npm 11. The committed `package-lock.json` is authoritative; install with `npm ci`.
- Run one application process on the initial single VPS. The application rate limiter is bounded and in-memory, so counters reset on restart and are not shared between processes. Move the same policies to a shared store before horizontal scaling.
- The reverse proxy must overwrite `X-Forwarded-For` and `X-Real-IP` rather than append client-supplied values. When Cloudflare is enabled, only trust `CF-Connecting-IP` from Cloudflare-origin traffic.

## Required production configuration

Copy `.env.example` to the server's protected environment store; do not commit `.env` files. Values without the `NEXT_PUBLIC_` prefix are server-only secrets.

- `DATABASE_URL`: PostgreSQL connection string. Use `DATABASE_URL_POOLED` only when the runtime provides a pooler.
- `NEXT_PUBLIC_BASE_URL`: canonical HTTPS public origin.
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`: matching production Clerk instance keys.
- `ADMIN_EMAILS` and/or `ADMIN_USER_IDS`: explicit admin allowlist. Production has no admin fallback.
- `CRON_SECRET`: unique random value of at least 32 bytes. It is required even when an admin manually triggers loyalty expiration.
- `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`: base64-encoded 32-byte key, kept stable across restarts.
- `CMI_CLIENT_ID` and `CMI_STORE_KEY`: required only when `NEXT_PUBLIC_ENABLE_CMI=true`.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and WhatsApp sender/template variables: required only when WhatsApp notifications are enabled.

The `HEYPARA_*` variables affect only the offline import script and are not needed by the running storefront.

## Railway deployment

Use PostgreSQL 16, an application service with one replica and a persistent media volume. Set the repository root and deployment branch to `category-reorder` (or the production branch once merged). The `railway.json` file specifies Railpack, `npm run build`, `npm run db:deploy` as the pre-deploy command, `npm start -- --hostname 0.0.0.0 --port $PORT` and `/api/health`. Set `RAILPACK_NODE_NPM_INSTALL` to `npm ci --include=dev`; Node and npm are specified in `package.json`.

Set `DATABASE_URL` to the private database reference (`${{Postgres.DATABASE_URL}}`, adjusting the service name). Leave `DATABASE_URL_POOLED` empty unless a pooler is configured. The Prisma migration CLI remains installed with production dependencies. The build renders database-backed routes on demand, and migrations execute during pre-deploy when the private network is available.

Mount the application volume at `/data/media` and set `MEDIA_STORAGE_PATH=/data/media`. The startup initializer creates the media directories without overwriting existing files. Bundled `public/static-assets` and legacy `images` remain available through their existing URLs as read fallbacks. New uploads and thumbnails are written to the volume and served dynamically. If migrating files that exist only on a previous local filesystem, copy those files into the corresponding volume subdirectories before opening the store. Back up the database and media volume independently.

Use `npm run db:deploy` for schema changes. `db:seed`, `db:setup`, `db:migrate` and `db:push` are development commands and are blocked in production and on Railway. The demo seed deletes existing application records. Set an admin allowlist with a real production Clerk account.

Generate a domain in Railway or configure a custom domain and its DNS verification records. Set `NEXT_PUBLIC_BASE_URL` and the matching Clerk production keys before rebuilding; enable CMI and WhatsApp only with their provider configuration verified. Use a separate staging environment for integration checks before production.

## Monitoring and scheduled work

- `GET /api/health` checks the application and a lightweight `SELECT 1` database query. It returns only `{"status":"ok"}` or `{"status":"unavailable"}` and must not be publicly cached.
- Schedule a daily `POST /api/admin/loyalty/expire` with `Authorization: Bearer <CRON_SECRET>`. Per-lot unique idempotency keys make retries safe. Do not configure a timer until deployment.
- CMI callbacks are authenticated by their HMAC and deliberately do not use the normal aggressive public-route rate limits. Apply conservative edge/network limits separately.

## Credential rotation before staging

Rotate every currently provisioned database password, Clerk secret key, Twilio auth token, CMI store key, cron bearer secret, and Server Action encryption key before the first external staging deployment. Update the protected server environment and provider dashboards together; never paste values into issues, CI YAML, logs, or documentation.

## Manual browser/payment checks

After an HTTPS staging environment exists, verify Clerk sign-in/sign-out/admin denial, remote product imagery, CMI form submission/callbacks, WhatsApp delivery, multi-image uploads at the documented limits, CSP console reports, and reverse-proxy client IP handling.

## Known development-tool advisory

As of 2026-12-19, `npm audit --omit=dev` reports zero vulnerabilities. Prisma CLI and Client are pinned to 6.19.2; scoped overrides for Prisma's `deepmerge-ts` and `effect` dependencies resolve security advisories while retaining the Prisma 6 CLI. Client generation, schema validation and migration deployment were verified with these overrides. Recheck the overrides when updating Prisma to a release with patched upstream dependencies.

The 2026-10-07 full audit reported the high-severity `braces` stack-exhaustion advisory through `eslint-config-next` and the shadcn/ts-morph/fast-glob development toolchain. Recheck development-tool advisories during routine maintenance and upgrade normally when the upstream toolchains publish compatible fixes.
