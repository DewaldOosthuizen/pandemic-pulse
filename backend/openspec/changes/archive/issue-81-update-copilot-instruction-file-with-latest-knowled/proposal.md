# Proposal: Update Copilot Instructions and README (Issue #81)

## Problem

Two documentation artifacts need to be updated or created to accurately reflect the
current state of the codebase:

1. `.github/copilot-instructions.md` — this file does not exist yet. GitHub Copilot
   has no project-level context, which means AI suggestions lack knowledge of the
   tech stack, architectural patterns, env-var conventions, and known bugs in this
   repo.

2. `README.md` — the existing README contains inaccuracies and gaps:
   - The Third party integrations section lists raw upstream API URLs but does not
     describe what endpoints this backend actually exposes.
   - The `APPSETTING_*` env-var block documents only four variables and omits
     `APPSETTING_CORS_ORIGINS`, `APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS`, and
     `APPSETTING_DEBUG`.
   - The "Activity Generatort" typo exists in the integrations section.
   - The document gives no overview of the source tree or architecture.


## Tech Stack (actual, as read from package.json and source)

- Runtime: Node.js ^24, npm ^10
- Language: TypeScript 5.6.3
- Framework: Express ^4.21.2
- Logging: typescript-logging ^2.1.0 (Log4TS style, via loggerConfig.ts)
- Env validation: envalid ^8.0.0 (imported in app.ts; validation block currently
  commented out)
- Scheduling: node-schedule ^2.1.1 (used in quoteRoutes.ts)
- Other deps: body-parser ^1.20.3, cors ^2.8.5, dotenv ^16.6.1
- Dev: nodemon ^3.0.3, ts-node ^10.9.2, @types/* matching above


## Actual Route Inventory

All routes are mounted in `src/app/restRoutes.ts`.

| Prefix              | File                                         | Endpoint(s)                                   | Upstream                              |
|---------------------|----------------------------------------------|-----------------------------------------------|---------------------------------------|
| /stats              | src/app/routes/stats/statsRoutes.ts          | GET /stats/health                             | none (local health check)             |
|                     |                                              | GET /stats/all                                | disease.sh /v3/covid-19/all           |
|                     |                                              | GET /stats/country                            | disease.sh /v3/covid-19/countries     |
|                     |                                              | GET /stats/historical?country=&days=          | disease.sh /v3/covid-19/historical/:c |
|                     |                                              | GET /stats/continents                         | disease.sh /v3/covid-19/continents    |
| /vaccine            | src/app/routes/vaccine/vaccineRoutes.ts      | GET /vaccine/vaccines                         | disease.sh /v3/covid-19/vaccine       |
| /news               | src/app/routes/news/newsRoutes.ts            | GET /news/search?keyword=&language=&page=     | newsapi.org /v2/everything            |
| /quotes             | src/app/routes/quotes/quoteRoutes.ts         | GET /quotes/inspirational-quotes              | api.quotable.io /quotes (cached daily)|
| /activity-generator | src/app/routes/activityGenerator/activityGeneratorRoutes.ts | GET /activity-generator/generate?participants=&type= | www.boredapi.com /api/activity |


## Known Bugs / Quirks (to document in Copilot instructions)

1. `resourceResponseHandler.ts` line 6 and line 13: the env-var name is `DUBUG`
   (not `DEBUG`). Both `returnError` and `returnSuccess` check
   `process.env.DUBUG`. This is a typo and means verbose logging is never
   activated unless the caller deliberately sets `DUBUG`.

2. `activityGeneratorRoutes.ts` line 29: when `req.query.type` is truthy, the
   code appends `req.query.language` instead of `req.query.type`:
   ```typescript
   // BEFORE (line 29, activityGeneratorRoutes.ts)
   url += `&type=${req.query.language}`;
   ```
   The `type` filter is therefore never forwarded correctly to the upstream API.

3. `quoteRoutes.ts`: quotes are fetched from `api.quotable.io/quotes` on first
   request, cached in the module-level `quoteList` array, and a random entry is
   selected. A `node-schedule` job refreshes the cache daily at midnight. The
   cache is in-process memory only (lost on restart).

4. `app.ts`: the `envalid` `cleanEnv` call is commented out, so env-var
   validation is not enforced at startup.


## Solution

### 1. Create `.github/copilot-instructions.md`

Create the file with complete, accurate project context so Copilot (and any AI
tool that reads this file) has reliable information.

#### After (full new file)

```markdown
# Copilot Instructions — covid19-hub-backend

## Project Purpose

COVID-19 Hub Backend is a TypeScript/Express REST API that aggregates COVID-19
statistics, news, vaccine data, inspirational quotes, and activity suggestions from
several third-party APIs and exposes them as a unified backend for the covid19-hub
frontend.

## Tech Stack

- Node.js ^24 / npm ^10
- TypeScript 5.6.3
- Express ^4.21.2
- body-parser ^1.20.3, cors ^2.8.5, dotenv ^16.6.1
- envalid ^8.0.0 (validation block in app.ts is currently commented out)
- node-schedule ^2.1.1 (used to refresh the quotes cache daily at midnight)
- typescript-logging ^2.1.0 with Log4TS style (configured in src/app/config/loggerConfig.ts)

## Source Tree

```
src/
  app/
    app.ts                          Entry point — instantiates Server and calls listen()
    server.ts                       Express app setup: dotenv, middleware, route registration
    restRoutes.ts                   Mounts all route groups onto a single Express Router
    config/
      loggerConfig.ts               Exports getLogger(name) using Log4TSProvider
    resource-response-handling/
      resourceResponseHandler.ts    returnSuccess() / returnError() helpers
    routes/
      stats/statsRoutes.ts          COVID stats from disease.sh
      vaccine/vaccineRoutes.ts      Vaccine data from disease.sh
      news/newsRoutes.ts            News search from newsapi.org
      quotes/quoteRoutes.ts         Inspirational quotes from api.quotable.io (daily cache)
      activityGenerator/activityGeneratorRoutes.ts  Activities from www.boredapi.com
```

## Environment Variables

All variables use the `APPSETTING_` prefix and are loaded via `dotenv` in `server.ts`.

| Variable                              | Required | Description                                              |
|---------------------------------------|----------|----------------------------------------------------------|
| APPSETTING_PORT                       | No       | Port to listen on (default 8080)                         |
| APPSETTING_ENABLE_CORS                | No       | Set to `true` to enable CORS middleware                  |
| APPSETTING_CORS_ORIGINS               | No       | Comma-separated allowed origins (defaults to `*`)        |
| APPSETTING_NEWS_API_KEY               | Yes*     | API key for newsapi.org (* required for /news/search)    |
| APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS| No       | Timeout for upstream HTTP requests in ms (default 30000) |
| APPSETTING_DEBUG                      | No       | Log app config at startup when set to any truthy value   |

NOTE: There is a typo in `resourceResponseHandler.ts` — it checks `process.env.DUBUG`
(not `DEBUG`) for verbose request/response logging. Do not introduce a new `DEBUG`
variable; reference `DUBUG` if you need to match current behaviour.

## Route Reference

| Method | Path                                          | Description                              |
|--------|-----------------------------------------------|------------------------------------------|
| GET    | /stats/health                                 | Health check — returns `{ status: "up" }`|
| GET    | /stats/all                                    | Global COVID-19 totals                   |
| GET    | /stats/country                                | All countries sorted by name             |
| GET    | /stats/historical?country=&days=              | Historical data for a country            |
| GET    | /stats/continents                             | Data per continent                       |
| GET    | /vaccine/vaccines                             | Vaccine coverage data                    |
| GET    | /news/search?keyword=&language=&page=         | News articles via newsapi.org            |
| GET    | /quotes/inspirational-quotes                  | A random inspirational quote (daily cache)|
| GET    | /activity-generator/generate?participants=&type= | A random activity suggestion          |

## Known Bugs

- `activityGeneratorRoutes.ts` line 29: `req.query.language` is used instead of
  `req.query.type` when appending the `type` query parameter to the upstream URL.
  The `type` filter is therefore silently ignored.
- `resourceResponseHandler.ts` uses `process.env.DUBUG` (typo for `DEBUG`) on
  lines 6 and 13. Verbose logging is never triggered unless `DUBUG` is explicitly set.
- `app.ts`: the `envalid` validation block is commented out; env-vars are not
  validated at startup.

## Coding Conventions

- All loggers are created with `getLogger(moduleName)` from `loggerConfig.ts`.
- Route handlers use `ResourceHandler.returnSuccess()` and `ResourceHandler.returnError()`
  to produce a consistent response envelope: `{ status, message, payload? }`.
- Upstream HTTP calls use the Node.js built-in `https` module, not `axios` or `fetch`.
- CORS preflight is handled automatically via the `cors` middleware when enabled.
```


### 2. Update `README.md`

Fix the typo, add the `.env` variable table (including missing vars), and add a
brief architecture/route summary.

#### Before (lines 1-36, README.md)

```markdown
# covid19-hub-backend

This project, COVID-19 Hub Backend, is a backend service developed primarily in TypeScript to support a COVID-19 information hub. It is 
designed to handle data processing, API integrations, and backend functionalities, leveraging modern technologies and containerized deployment 
through Docker for scalability and reliability.

- [covid19-hub-backend](#covid19-hub-backend)
  - [Third party integrations](#third-party-integrations)
  - [Run](#run)

## Third party integrations

- ✅ Free News API: <https://rapidapi.com/newscatcher-api-newscatcher-api-default/api/free-news/>
- ✅ Covid data: <https://disease.sh/docs>
  - ❌ /vaccines
- ✅ Inspirational Quotes: <https://api.quotable.io>
- Activity Generatort: <www.boredapi.com>
  - ❌ /api/activity

## Run

Before your first run install all node dependencies ```npm install```.

In order to run this application locally, you would need to create a file called .env
in the root directory. Add the following fields with their appropriate values.

```shell
APPSETTING_PORT=8080
APPSETTING_ENABLE_CORS=true
APPSETTING_NEWS_API_KEY={{free...ey}}
APPSETTING_DEBUG=true
```

Inside your project root folder run ```npm run start:dev```. You have now started your server.
```

#### After (full replacement)

```markdown
# covid19-hub-backend

COVID-19 Hub Backend is a TypeScript/Express REST API that aggregates COVID-19
statistics, news, vaccine data, inspirational quotes, and random activity suggestions
from several third-party APIs into a unified backend for the covid19-hub frontend.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [API Reference](#api-reference)
- [Third-party Integrations](#third-party-integrations)
- [Run](#run)

## Tech Stack

- Node.js ^24 / npm ^10
- TypeScript 5.6.3
- Express ^4.21.2
- dotenv, envalid, body-parser, cors
- typescript-logging (Log4TS style)
- node-schedule (daily quote cache refresh)

## Architecture

```
src/app/
  app.ts              Entry point
  server.ts           Express setup (dotenv, middleware, routes)
  restRoutes.ts       Route registration
  config/loggerConfig.ts
  resource-response-handling/resourceResponseHandler.ts
  routes/
    stats/            disease.sh stats
    vaccine/          disease.sh vaccines
    news/             newsapi.org search
    quotes/           api.quotable.io (in-memory daily cache)
    activityGenerator/ www.boredapi.com
```

## API Reference

| Method | Path                                             | Description                          |
|--------|--------------------------------------------------|--------------------------------------|
| GET    | /stats/health                                    | Health check                         |
| GET    | /stats/all                                       | Global COVID-19 totals               |
| GET    | /stats/country                                   | All countries sorted by name         |
| GET    | /stats/historical?country=&days=                 | Historical data for a country        |
| GET    | /stats/continents                                | Data per continent                   |
| GET    | /vaccine/vaccines                                | Vaccine coverage data                |
| GET    | /news/search?keyword=&language=&page=            | News search via newsapi.org          |
| GET    | /quotes/inspirational-quotes                     | Random quote (refreshed daily)       |
| GET    | /activity-generator/generate?participants=&type= | Random activity suggestion           |

## Third-party Integrations

- [disease.sh](https://disease.sh/docs) — COVID-19 statistics and vaccine data
- [newsapi.org](https://newsapi.org) — News search (requires API key)
- [api.quotable.io](https://api.quotable.io) — Inspirational quotes
- [www.boredapi.com](https://www.boredapi.com) — Activity suggestions

## Run

Install dependencies:

```shell
npm install
```

Create a `.env` file in the project root with the following variables:

| Variable                               | Required | Default | Description                                  |
|----------------------------------------|----------|---------|----------------------------------------------|
| APPSETTING_PORT                        | No       | 8080    | Port the server listens on                   |
| APPSETTING_ENABLE_CORS                 | No       | false   | Set to `true` to enable CORS                 |
| APPSETTING_CORS_ORIGINS                | No       | *       | Comma-separated allowed origins              |
| APPSETTING_NEWS_API_KEY                | Yes*     |         | API key for newsapi.org                      |
| APPSETTING_UPSTREAM_REQUEST_TIMEOUT_MS | No       | 30000   | Upstream HTTP timeout in milliseconds        |
| APPSETTING_DEBUG                       | No       |         | Log loaded config at startup when set        |

Example `.env`:

```shell
APPSETTING_PORT=8080
APPSETTING_ENABLE_CORS=true
APPSETTING_NEWS_API_KEY=your_key_here
APPSETTING_DEBUG=true
```

Start the development server:

```shell
npm run start:dev
```
```
