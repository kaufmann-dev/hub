# Hub

[Development](#development) · [Environment](#environment) · [Features](#features) ·
[Local Production](#local-production) · [Authentication Setup](#authentication-setup) ·
[Coolify Deployment](#coolify-deployment) · [AGENTS.md][agents]

A personal startpage for websites, GitHub projects, live city clocks and weather, and stock-market
status cards. Includes an OIDC-protected `/admin` area for managing links, cities, watchlists, and
visibility.

## Development

Requires Node 26, pnpm 12, and PostgreSQL.

1. Start a local PostgreSQL container:

   ```bash
   podman run --name postgres-sveltekit \
     -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=hub \
     -p 5432:5432 -v postgres-sveltekit-data:/var/lib/postgresql \
     -d postgres:18-alpine
   ```

2. Copy `.env.example` to `.env`, set `DATABASE_URL="postgres://postgres:postgres@localhost:5432/hub"`,
   and fill in the OIDC variables (see [Environment](#environment)).
3. Install dependencies, apply the migrations, seed initial data, and start the dev server:

   ```bash
   pnpm install
   pnpm db:migrate
   pnpm db:seed
   pnpm dev
   ```

GitHub projects populate on first load via background sync or **Sync now** in `/admin`. The
canonical exchange catalog is migration-managed and does not rely on `pnpm db:seed`.

| Command            | Purpose                                  |
| ------------------ | ---------------------------------------- |
| `pnpm dev`         | Start dev server                         |
| `pnpm check`       | Run `svelte-check` and TypeScript checks |
| `pnpm lint`        | Run Prettier and ESLint checks           |
| `pnpm test`        | Run Vitest unit tests                    |
| `pnpm build`       | Build production app (`build/`)          |
| `pnpm db:migrate`  | Apply migrations to the dev database     |
| `pnpm db:generate` | Generate SQL migrations in `drizzle/`    |
| `pnpm db:seed`     | Seed websites and cities (idempotent)    |
| `pnpm db:studio`   | Open Drizzle Studio                      |

## Environment

Copy `.env.example` to `.env` and fill it in:

| Variable             | Required | Purpose                                                                                |
| -------------------- | -------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | Yes      | PostgreSQL connection string                                                           |
| `ORIGIN`             | Yes      | Public origin; embedded at build time as SvelteKit's `paths.origin` for CSRF/form POST |
| `OIDC_ISSUER`        | Yes      | OIDC issuer URL for discovery                                                          |
| `OIDC_CLIENT_ID`     | Yes      | Confidential OIDC client ID                                                            |
| `OIDC_CLIENT_SECRET` | Yes      | Confidential OIDC client secret                                                        |
| `GITHUB_USERNAME`    | No       | GitHub account whose repos are synced (default `kaufmann-dev`)                         |
| `GITHUB_TOKEN`       | No       | Syncs private owned repos, raises API rate limit, and enables Dependabot indicators    |

## Features

- **Filter bar**: Sticky top bar that filters websites and GitHub projects client-side as you type
  (press `/` to focus).
- **Clocks & weather**: Live city clocks (IANA timezone) with Open-Meteo weather (no API key),
  refreshed every 10 minutes and on tab focus.
- **Market status**: Curated stock-exchange cards with live open/closed countdowns backed by a
  local schedule engine and `date-holidays` rules.
- **Websites**: Personal and third-party links with cached, theme-aware favicons (with custom
  light/dark upload overrides) and server-side availability checks.
- **GitHub projects**: Auto-synced from `GITHUB_USERNAME` (skipping forks) with visibility/status
  filters (archived projects are off by default), Dependabot indicators, and per-project overrides,
  favorites (shown first), and drag ordering in `/admin`.
- **Admin (`/admin`)**: OIDC-protected dashboard for website/city CRUD, exchange watchlist
  management, visibility toggles, drag-and-drop ordering, bulk icon refresh, and manual sync.

## Local Production

```bash
podman compose up --build
```

Starts PostgreSQL and the app on `:3000`, applying Drizzle migrations on startup. Set `ORIGIN`,
`OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, and optionally `GITHUB_TOKEN` in `.env` or
your environment first. To seed the compose database (exposed on host port `5433`) once:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5433/hub pnpm db:seed
```

## Authentication Setup

Hub protects `/admin` with an OIDC Authorization Code + PKCE S256 flow against a confidential
Pocket ID client. The provider's access policy is the sole admission gate, and the app creates a
server-side session (24 h idle / 7 d absolute) with an `HttpOnly` cookie.

- Public Client: Off
- Callback URL: `/auth/callback`
- Logout Callback URL: `/`
- Required variables (see [Environment](#environment)): `OIDC_ISSUER`, `OIDC_CLIENT_ID`,
  `OIDC_CLIENT_SECRET`, and `ORIGIN`

## Coolify Deployment

Deployed via Coolify's **Railpack** build pack. Railpack uses `packageManager` and `engines.node`
from `package.json`, and `railpack.json` runs `node scripts/migrate.mjs && node build` on start.
The adapter-node server binds to the `PORT` Coolify injects.

| Setting        | Value    |
| -------------- | -------- |
| Build Pack     | Railpack |
| Base Directory | `/`      |

### Environment Variables

Required:

- `DATABASE_URL` — PostgreSQL connection string
- `ORIGIN` — public origin, such as `https://<your-domain>`; keep it available at build time
  (Coolify's default) because the build embeds it as SvelteKit's `paths.origin` for form POST/CSRF
  checks
- `OIDC_ISSUER` — OIDC issuer URL for discovery
- `OIDC_CLIENT_ID` — confidential OIDC client ID
- `OIDC_CLIENT_SECRET` — confidential OIDC client secret

Optional:

- `GITHUB_USERNAME` — GitHub account to sync (default `kaufmann-dev`)
- `GITHUB_TOKEN` — enables private owned repos and raises the GitHub API rate limit; Dependabot
  alert indicators require repository administration read access (fine-grained "Administration:
  read", or classic `repo` scope)

[agents]: AGENTS.md
