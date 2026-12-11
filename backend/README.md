# covid19-hub-backend

COVID-19 Hub Backend is a TypeScript/Express REST API that aggregates COVID-19
statistics, news, vaccine data, inspirational quotes, and random activity suggestions
from several third-party APIs into a unified backend for the covid19-hub frontend.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [API Reference](#api-reference)
- [Third-party Integrations](#third-party-integrations)
- [Environment Variables](#environment-variables)
- [Development](#development)
- [Testing](#testing)
- [Docker](#docker)
- [Vercel](#vercel)
- [Azure App Service](#azure-app-service)
- [Rate Limiting](#rate-limiting)
- [Architecture Decision Documents](docs/add/README.md)

---

## Tech Stack

- Node.js ^24 / npm ^11
- TypeScript 5.6.3
- Express ^4.21.2
- dotenv, envalid, cors, express-rate-limit
- typescript-logging (Log4TS style)
- node-schedule (daily quote cache refresh)

---

## Architecture

```mermaid
---
config:
    treeView:
        rowIndent: 30
        lineThickness: 3
    themeVariables:
        treeView:
            labelFontSize: '20px'
            labelColor: '#773d3d'
            lineColor: '#03e8f8'
---
treeView-beta
  "root"
    "api/"
      "index.ts - Vercel entry point; env validation; exports Express app"
    "vercel.json - Vercel runtime and rewrite config"
    "src/"
      "app/"
        "app.ts - Entry point; env validation; Server instantiation"
        "server.ts - Express setup: dotenv, middleware, global rate limiter, routes"
        "restRoutes.ts - Mounts all route groups onto a single Express Router"
        "config/"
          "loggerConfig.ts - Exports getLogger using Log4TSProvider"
        "http/"
          "httpClient.ts - Shared typed GET helper: chunk accumulation, JSON parsing, timeout"
        "resource-response-handling/"
          "resourceResponseHandler.ts - returnSuccess/returnError unified response envelope"
        "utils/"
          "errorUtils.ts - toErrorMessage, upstreamStatus, safe error handling"
          "inputValidation.ts - validateLanguage, ValidationError"
        "types/"
          "apiResponse.ts - ApiResponse(T) shape"
        "routes/"
          "stats/"
            "statsRoutes.ts - COVID stats via disease.sh"
          "vaccine/"
            "vaccineRoutes.ts - Vaccine coverage via disease.sh"
          "news/"
            "newsRoutes.ts - News search via newsapi.org; rate-limited"
          "quotes/"
            "quoteRoutes.ts - Inspirational quotes via zenquotes.io; in-memory daily cache"
          "activityGenerator/"
            "activityGeneratorRoutes.ts - Random activity via bored-but-wired.onrender.com"
```

All upstream HTTP calls go through `httpClient.getJson<T>()`. Route handlers produce
consistent response envelopes via `ResourceHandler.returnSuccess()` / `returnError()`.

---

## API Reference

| Method | Path                                              | Description                               |
|--------|---------------------------------------------------|-------------------------------------------|
| GET    | /stats/health                                     | Health check — returns `{ status: "up" }` |
| GET    | /stats/all                                        | Global COVID-19 totals                    |
| GET    | /stats/country                                    | All countries sorted by name              |
| GET    | /stats/historical?country=&days=                  | Historical data for a country             |
| GET    | /stats/continents                                 | Data per continent                        |
| GET    | /vaccine/vaccines                                 | Vaccine coverage data                     |
| GET    | /news/search?keyword=&language=&page=             | News search via newsapi.org               |
| GET    | /quotes/inspirational-quotes                      | Random quote (cache refreshed daily)      |
| GET    | /activity-generator/generate?participants=&type=  | Random activity suggestion                |

All successful responses follow the envelope:

```json
{ "status": 200, "message": "...", "payload": { ... } }
```

Error responses:

```json
{ "status": 502, "message": "...", "error": true }
```

---

## Third-party Integrations

| Service | Used for | Docs |
|---------|----------|------|
| [disease.sh](https://disease.sh/docs) | COVID-19 statistics and vaccine data | https://disease.sh/docs |
| [newsapi.org](https://newsapi.org/docs) | News article search | Requires `APPSETTING_NEWS_API_KEY` |
| [zenquotes.io](https://zenquotes.io) | Inspirational quotes (daily cache refresh) | Free, no key required |
| [bored-but-wired](https://bored-but-wired.onrender.com) | Activity suggestions | Community-maintained BoredAPI fork |

---

## Environment Variables

All variables use the `APPSETTING_` prefix and are loaded via `dotenv` in `server.ts`.

| Variable                               | Required | Default | Description                                                                 |
|----------------------------------------|----------|---------|-----------------------------------------------------------------------------|
| APPSETTING_PORT                        | No       | 3000    | Port the server listens on                                                  |
| APPSETTING_ENABLE_CORS                 | No       | false   | Set to `true` to enable CORS middleware                                     |
| APPSETTING_CORS_ORIGINS                | No       | `""`    | Comma-separated list of allowed CORS origins (e.g. `https://app.example.com,https://admin.example.com`). Empty string disables CORS (all cross-origin requests denied). Only read when `APPSETTING_ENABLE_CORS=true`. |
| APPSETTING_NEWS_API_KEY                | Yes*     | —       | API key for newsapi.org (* required only for `/news/search`)                |
| APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS | No       | `30000` | Milliseconds before an outbound upstream HTTP request is aborted with an `Upstream timeout` error. Must be a valid integer; a non-numeric value causes a startup validation error. |
| APPSETTING_DEBUG                       | No       | —       | Log safe startup config when set to any truthy value                        |
| APPSETTING_TRUST_PROXY                 | No       | Vercel: `1`, elsewhere: `false` | Express `trust proxy` setting used for `req.ip` and `express-rate-limit` key generation. Accepts `true`, `false`, a numeric hop count such as `1`, or another Express-compatible trust-proxy value. On Vercel, `false` is invalid because the platform always sends forwarded proxy headers; the backend now forces `1` and logs a warning instead of allowing a broken configuration. |
| APPSETTING_REDIS_URL                   | No       | —       | Redis connection URL (e.g. `redis://localhost:6379`). When absent the rate limiters fall back to the default in-memory MemoryStore. |

Example `.env`:

```shell
APPSETTING_PORT=3000
APPSETTING_ENABLE_CORS=true
APPSETTING_CORS_ORIGINS=http://localhost:4203
APPSETTING_NEWS_API_KEY=your_key_here
APPSETTING_DEBUG=true
APPSETTING_TRUST_PROXY=false
```

### Port resolution

`APPSETTING_PORT` has one default: `3000`. Both entry points declare the same
envalid contract, `APPSETTING_PORT: port({ default: 3000 })` — `backend/src/app/app.ts`
for local runs and `backend/api/index.ts` for Vercel. `envalid`'s `cleanEnv`
validates into a new object and does not write the default back into
`process.env`, so the port is not assumed to be present there.

Every listener resolves the port through the shared `getPort()` helper in
`backend/src/app/port.ts`, which returns the configured value, or `3000` when the
variable is unset or empty. Non-numeric and out-of-range values throw instead of
silently falling back to a different port. `backend/api/index.ts` validates the
same contract and exports the app for serverless invocation without listening;
the local entry point constructs `Server` and calls `listen()`, so both flows
converge on `3000` by default.

### Trust proxy guidance

- Local development with the backend exposed directly on `localhost` or via the
  current `docker-compose.yml` should keep `APPSETTING_TRUST_PROXY=false`.
- Vercel is auto-detected and defaults to `trust proxy = 1`, so
  `APPSETTING_TRUST_PROXY` is usually unnecessary there. Do not set it to
  `false`; the backend will override that invalid value to `1` and log a
  warning because Vercel always forwards proxy headers.
- Azure App Service and other single-hop reverse proxy setups should normally set
  `APPSETTING_TRUST_PROXY=1`.
- If you add an extra proxy layer (for example Nginx, Caddy, Traefik, Cloudflare,
  or Application Gateway) use the correct hop count or another Express-compatible
  trust-proxy value instead of guessing.

This setting matters because both the global limiter and the `/news/search`
limiter use `express-rate-limit`, which reads the client IP from Express. If a
proxy injects `X-Forwarded-For` but Express still has `trust proxy=false`, the
backend logs `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` and rate limiting can identify
clients incorrectly.

---

## Development

### Prerequisites

- Node.js 24 (see `.nvmrc` or `engines` in `package.json`)
- npm 11

### Install

```shell
npm install
```

### Run locally

```shell
npm run start:dev     # nodemon watch — restarts on src changes
```

### Lint

```shell
npm run lint          # ESLint — reports errors and warnings
npm run lint:fix      # ESLint — auto-fix where possible
```

ESLint is configured in `eslint.config.mjs` using `typescript-eslint` flat config.
Source files use `recommendedTypeChecked` rules; test files use `recommended` to allow
liberal mocking patterns. Key enforced rules:

- `@typescript-eslint/no-floating-promises` — all async calls must be awaited or handled
- `@typescript-eslint/no-unused-vars` — unused vars are errors (underscore prefix exempted)
- `no-console` — console calls warned in src (allowed in tests)

### Format

```shell
npm run format        # Prettier — rewrite all src files
npm run format:check  # Prettier — check without writing (used in CI)
```

Prettier config lives in `.prettierrc.json`:
- singleQuote, semi, trailingComma: es5, printWidth: 120, tabWidth: 2, endOfLine: lf

### Build

```shell
npm run build         # tsc — compiles to dist/
```

### CI parity

The shared workflow at [`../.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs backend dependency installation, production dependency audit, lint, Jest tests, and a TypeScript build on pull requests and pushes to `main`. The same workflow deploys both Vercel projects from the repository root after both application gates pass.

Run `make ci` from the repository root to reproduce the full frontend and backend checks locally. For backend-only checks, use the commands in the sections above.

---

## Testing

```shell
npm test              # Jest — all suites with coverage report
npm run test:watch    # Jest watch mode for TDD
```

### Test types

| Pattern | Description |
|---------|-------------|
| `*.test.ts` in `__tests__/` | Unit and integration tests — all external calls mocked |
| `*.contract.test.ts` | Contract tests — verify upstream API response shape using nock fixtures |

### Contract tests

Contract tests live in `src/app/__tests__/*.contract.test.ts` and use
[nock](https://github.com/nock/nock) v13 to intercept outbound HTTP calls,
validating that each upstream API response still matches the shape the application
expects.

> **Why nock 13?** nock 14 uses `@mswjs/interceptors` under the hood. When Jest
> runs multiple test files sequentially in the same process, nock 14 interceptors
> stack on the shared `https` module across files and corrupt each other.
> nock 13 patches `https` directly; Jest's module isolation keeps each file's
> nock instance fully independent.

Fixture files are stored in `src/app/__tests__/fixtures/`:

| Fixture file                         | Upstream API                         |
|--------------------------------------|--------------------------------------|
| `disease-sh-all.json`                | disease.sh `/v3/covid-19/all`        |
| `disease-sh-countries.json`          | disease.sh `/v3/covid-19/countries`  |
| `disease-sh-historical-country.json` | disease.sh `/v3/covid-19/historical` |
| `disease-sh-continents.json`         | disease.sh `/v3/covid-19/continents` |
| `disease-sh-vaccine.json`            | disease.sh `/v3/covid-19/vaccine`    |
| `newsapi-search.json`                | newsapi.org `/v2/everything`         |
| `zenquotes-quotes.json`              | zenquotes.io `/api/quotes`           |
| `boredapi-activity.json`             | bored-but-wired `/api/activity`      |

To update a fixture, fetch a real response from the upstream and replace the
corresponding JSON file. Then run the contract tests to confirm the application
handles the updated shape:

```shell
npm test -- --testPathPatterns=contract
```

Contract tests run as part of the backend Jest suite using the checked-in fixtures; there is no separate nightly live-contract workflow.

### Coverage

Coverage is collected from `src/**/*.ts` (excluding entry points and test files).
Thresholds enforced: 80% lines, branches, and statements globally.

```shell
npm test              # coverage report written to coverage/lcov-report/index.html
```

---

## Docker

Build and run with Docker Compose (no API key — news route unavailable):

```shell
docker-compose up --build
```

Build with secrets via Docker build args:

```shell
docker build \
  --build-arg APPSETTING_PORT=3000 \
  --build-arg APPSETTING_ENABLE_CORS=true \
  --build-arg APPSETTING_DEBUG=true \
  -t covid19-hub-backend .
```

The Dockerfile uses a two-stage build:
- **build-env** (node:24-alpine) — `npm ci`, `tsc`
- **run-env** (node:24-bullseye-slim) — copies compiled output, starts the server

For the current Compose setup, the app is published directly on port 3000 and is
not behind an additional reverse proxy, so `APPSETTING_TRUST_PROXY=false` is the
correct local default. If you later place Nginx/Traefik/Caddy in front of the
container, update the environment accordingly.

---

## Vercel

This backend can run on Vercel as a Node.js serverless function while keeping
the existing local-development entry point unchanged.

### Files used for Vercel

- `api/index.ts` — Vercel entry point. It validates environment variables,
  creates the Express `Server`, and exports `server.app` instead of calling
  `listen()`.
- `vercel.json` — routes all incoming requests to `api/index.ts` and pins the
  function runtime to Node.js 24.
- `src/app/app.ts` — still used for local development and any traditional
  long-running Node host. It continues to call `listen()`.

`vercel.json` in this repository:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "functions": {
    "api/index.ts": {
      "runtime": "nodejs24.x",
      "maxDuration": 10
    }
  },
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/api/index"
    }
  ]
}
```

`api/index.ts` in this repository:

```ts
import { cleanEnv, num, port, str } from 'envalid';
import Server from '../src/app/server';

cleanEnv(process.env, {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
  APPSETTING_CORS_ORIGINS: str({ default: '' }),
  APPSETTING_TRUST_PROXY: str({ default: '' }),
  APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS: num({ default: 30_000 }),
});

const server = new Server();

export default server.app;
```

### How it works on Vercel

- Vercel invokes `api/index.ts` per request.
- Because `server.listen()` is never called on Vercel, no long-running HTTP
  listener is started.
- The quote route still works because it lazily fetches and caches quotes on the
  first request when memory is empty.
- The daily quote refresh scheduler is **not** started on Vercel, because that
  scheduler currently lives inside `Server.listen()` in `src/app/server.ts`.

### Vercel project settings

- **Framework Preset:** `Other`
- **Root Directory:** repository root (`covid19-hub-backend`)
- **Install Command:** `npm install`
- **Build Command:** optional. Leave empty for a minimal deploy, or use
  `npm run build` if you want type-checking during deployment.
- **Output Directory:** leave empty

Recommended `vercel` CLI flow:

```shell
vercel link
vercel env add APPSETTING_NEWS_API_KEY
vercel env add APPSETTING_ENABLE_CORS
vercel env add APPSETTING_CORS_ORIGINS
vercel env add APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS
vercel env add APPSETTING_DEBUG
vercel
```

### Environment variables on Vercel

Set these in the Vercel dashboard:

| Variable                               | Required | Notes |
|----------------------------------------|----------|-------|
| `APPSETTING_NEWS_API_KEY`              | Yes*     | Required for `/news/search` only |
| `APPSETTING_ENABLE_CORS`               | Usually  | Set to `true` for browser clients |
| `APPSETTING_CORS_ORIGINS`              | Usually  | Comma-separated allowed frontend origins |
| `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` | No     | Defaults to `30000` |
| `APPSETTING_DEBUG`                     | No       | Prefer `false` in production |
| `APPSETTING_TRUST_PROXY`               | No       | Optional override. When `VERCEL` is present the backend already defaults to `1`. Do not set this to `false` on Vercel; the backend treats that as invalid and forces `1` to keep forwarded-header rate limiting correct. |
| `APPSETTING_REDIS_URL`                 | No       | Leave unset unless shared Redis-backed rate limiting is needed later |

### Vercel-specific behavior and limits

- **Rate limiting:** when `APPSETTING_REDIS_URL` is not set, Express rate
  limiters fall back to in-memory storage. On Vercel this is instance-local, so
  limits are best-effort rather than globally shared.
- **Proxy headers:** Vercel sends `X-Forwarded-For`. The backend now auto-configures
  `trust proxy = 1` on Vercel so `express-rate-limit` can identify clients without
  emitting `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`. If `APPSETTING_TRUST_PROXY=false`
  is supplied in Vercel settings, the backend logs a warning and still forces `1`
  instead of accepting the broken value.
- **Redis optionality:** this repository keeps `APPSETTING_REDIS_URL` disabled
  by default. That is fine for now; just treat the current limits as per-instance
  protection rather than a globally enforced quota.
- **Quote scheduler:** the scheduled daily quote refresh does not run on Vercel.
  The route remains functional because it can repopulate the cache on demand.
- **Port handling:** `APPSETTING_PORT` is still validated for parity with local
  development, but it is not used by Vercel because the platform does not expose
  your app via a self-managed listener.

### Local versus Vercel entrypoints

- Local development keeps using `src/app/app.ts`, which validates env and calls
  `listen()`.
- Vercel uses `api/index.ts`, which validates the same env contract and exports
  the Express app for serverless invocation.
- No changes are required to the route modules for this hosting split.

### Deploy

```shell
vercel
```

For production:

```shell
vercel --prod
```

---

## Azure App Service (legacy hosting notes)

The shared workflow at [`../.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) deploys the backend to Vercel; it does not deploy to Azure. The following Azure settings are retained only for an explicitly configured Azure host or a future Azure-specific pipeline. Application settings are managed in the Azure portal, not stored in this repository.

Environment variables such as `APPSETTING_TRUST_PROXY` must be configured under App Service -> Configuration -> Application settings.

### Recommended Azure App Service settings

| Variable | Recommended value | Why |
|----------|-------------------|-----|
| `APPSETTING_ENABLE_CORS` | `true` for browser clients | Allows the Ionic frontend origin |
| `APPSETTING_CORS_ORIGINS` | your frontend URL(s) | Restricts cross-origin access |
| `APPSETTING_NEWS_API_KEY` | real API key | Required for `/news/search` |
| `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS` | `30000` or platform-specific value | Controls upstream timeout behavior |
| `APPSETTING_DEBUG` | `false` | Avoid noisy startup config logging in production |
| `APPSETTING_TRUST_PROXY` | `1` | Azure forwards requests through a proxy hop; this keeps `req.ip` and `express-rate-limit` correct |
| `APPSETTING_REDIS_URL` | optional | Only needed for shared cross-instance rate limiting |

### Why `APPSETTING_TRUST_PROXY=1` matters on Azure

Azure App Service commonly forwards traffic with `X-Forwarded-For`. Without a
matching Express `trust proxy` setting, `express-rate-limit` treats that as a
misconfiguration and logs:

```text
ERR_ERL_UNEXPECTED_X_FORWARDED_FOR
```

Setting `APPSETTING_TRUST_PROXY=1` tells Express to trust the first proxy hop,
which is the correct baseline for the current Azure App Service deployment
shape. If you later add more proxy layers in front of Azure, revisit the hop
count instead of leaving this value stale.

---

## Rate Limiting

Two layers of rate limiting protect the upstream NewsAPI quota and prevent abuse:

| Layer          | Scope               | Limit               | Response on breach     |
|----------------|---------------------|---------------------|------------------------|
| Global limiter | All routes (per IP) | 30 req / 60 seconds | HTTP 429 + Retry-After |
| News limiter   | GET /news/search    | 5 req / 60 seconds  | HTTP 429 + Retry-After |

Both limiters emit standard `RateLimit-*` and `Retry-After` response headers
(`standardHeaders: true`, `legacyHeaders: false`).

Correct rate limiting behind a proxy depends on `APPSETTING_TRUST_PROXY` being
configured for the deployment environment. When that value is wrong, the backend
can log proxy validation errors and bucket clients incorrectly.

When a limit is exceeded:

```json
{ "error": "Too many requests to /news/search. Please retry after the window expires." }
```

## Request Tracing

Every HTTP request is assigned a unique correlation ID that flows through the entire request lifecycle.

**How it works:**

- On each incoming request, the middleware checks for an `X-Request-Id` header.
- If present, the client-supplied value is used as-is.
- If absent, a new UUID v4 is generated automatically.
- The ID is stored in `res.locals.requestId` and echoed back in the `X-Request-Id` response header.
- All log entries (info and error) for that request are prefixed with `[<requestId>]`.

**Usage example:**

```text
# Supply your own trace ID
curl -H "X-Request-Id: my-trace-abc123" https://api.example.com/stats/all

# Response header will contain:
# X-Request-Id: my-trace-abc123
```

If no header is supplied, the response will include a generated UUID:

```text
X-Request-Id: 550e8400-e29b-41d4-a716-446655440000
```

This makes it easy to correlate client requests with server-side log entries.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for
the full workflow, including how to pick up an issue, branch naming conventions,
local validation steps, and the pull request process.
