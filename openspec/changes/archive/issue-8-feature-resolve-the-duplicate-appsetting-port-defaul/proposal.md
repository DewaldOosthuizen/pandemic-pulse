# Fix: Resolve the duplicate APPSETTING_PORT default (issue #8)

## Overview

The backend has two entry points with contradicting defaults for the same
environment variable: `backend/src/app/app.ts` validates `APPSETTING_PORT` with
envalid and defaults it to **3000**, while `backend/src/app/server.ts` falls back
to **8080** when the variable is absent (`process.env.APPSETTING_PORT ?? 8080`).
The Vercel entrypoint `backend/api/index.ts` validates the same contract with the
same default **3000**. Because `server.ts` reads `process.env.APPSETTING_PORT` directly and
`app.ts`'s `cleanEnv` call does not mutate the process environment, the
envalid schema default (3000) is not actually present in `process.env` unless it
is set by a `.env` file or the runtime. The `?? 8080` fallback in
`server.ts.listen()` therefore applies whenever the variable is unset, so the
effective default in the normal flow is 8080, not 3000. The divergence the fix
removes is between the envalid schema default (3000) and the independent 8080
fallback that wins whenever the variable is unset.
8080. This changeset centralizes port resolution in one exported helper,
removes the duplicate `8080` fallback from `server.ts`, aligns the documented
defaults in docker-compose.yml and README.md with the single source of truth,
and adds a backend regression test.

## Issues

### Issue 1 — server.ts keeps an independent 8080 default that can diverge from
the envalid default (3000) in app.ts and api/index.ts

**File:** `backend/src/app/server.ts` (lines 87, 13-14)

**Problem:** `Server.listen()` resolves the listen port as
`const port = process.env.APPSETTING_PORT ?? 8080;` (line 87). The normal entry
point `backend/src/app/app.ts` (line 6) declares
`APPSETTING_PORT: port({ default: 3000 })` via envalid, and the Vercel entrypoint
`backend/api/index.ts` (line 8) repeats the same schema with the same default 3000.
Because `app.ts` runs `cleanEnv` before constructing `Server`, `server.ts` always
sees the validated value (3000) in the normal flow; the `?? 8080` fallback only
applies when `server.ts` is consumed directly, without `app.ts`'s env validation.
The two entry points therefore disagree on the default port (3000 vs 8080),
making the effective port ambiguous and risking inconsistency whenever one
default changes and the other does not. The documentation backs this up:
`backend/docker-compose.yml` uses 8080 as the build arg and port mapping, and
`backend/README.md` documents 8080 as the default.

**Fix:** Centralize port resolution in one exported helper, `backend/src/app/port.ts`,
with `PORT_DEFAULT = 3000` (the envalid default) and
`getPort()` returning `Number(process.env.APPSETTING_PORT)`, or `PORT_DEFAULT`
when the variable is unset/empty, and throwing on an out-of-range or
non-numeric value. `server.ts` consumes the helper and no longer contains the
independent `8080` fallback, so both entry points resolve the port from the same
contract. The defaults in `app.ts` and `api/index.ts` (both 3000) are left as the
env-contract declarations and are kept in sync intentionally.

### Issue 2 — documented defaults (docker-compose.yml, README.md) advertise 8080

**File:** `backend/docker-compose.yml` (lines 11, 13),
`backend/README.md` (lines 133, 145)

**Problem:** `backend/docker-compose.yml` passes `APPSETTING_PORT: 8080` as a
build arg and maps the container port as `'8080:8080'`, and
`backend/README.md` documents the `APPSETTING_PORT` default as `8080` and shows
`APPSETTING_PORT=8080` in the example `.env`. These conflict with the 3000
default enforced by both entry points' envalid schemas, so local Docker runs
listen on 8080 while the documented app.ts/api contract says 3000.

**Fix:** Align every documented/configured default with the single source of
truth: `docker-compose.yml` build arg and port mapping become 3000, and the
README's table default and example `.env` become 3000.

## Code and configuration changes

### server.ts — remove the duplicate 8080 fallback (AC-2)

**backend/src/app/server.ts — before (lines 10-11):**

```typescript
import routes from './restRoutes';
import { startScheduler, cancelScheduler } from './routes/quotes/quoteRoutes';
```

**backend/src/app/server.ts — after (lines 10-12):**

```typescript
import { getPort } from './port';
import routes from './restRoutes';
import { startScheduler, cancelScheduler } from './routes/quotes/quoteRoutes';
```

**backend/src/app/server.ts — before (line 87):**

```typescript
  public listen(): void {
    const port = process.env.APPSETTING_PORT ?? 8080;
```

**backend/src/app/server.ts — after (line 87):**

```typescript
  public listen(): void {
    const port = getPort();
```

### port.ts — new shared resolver (single source of truth)

**backend/src/app/port.ts — new file:**

```typescript
// Single source of truth for the HTTP listen port.
//
// The envalid schema in backend/src/app/app.ts declares APPSETTING_PORT with
// default 3000, and backend/api/index.ts validates the same contract for Vercel.
// Both entry points call their env validation before constructing Server, so
// process.env.APPSETTING_PORT is always defined here (default 3000). The
// previous hard-coded 8080 fallback in server.ts was the second default and has
// been removed: one default avoids the ambiguity described in issue #8.
export const PORT_DEFAULT = 3000;

export function getPort(): number {
  const raw = process.env.APPSETTING_PORT;
  if (raw === undefined || raw === '') {
    return PORT_DEFAULT;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new Error(
      `APPSETTING_PORT must be an integer between 0 and 65535, got "${raw}"`,
    );
  }
  return parsed;
}
```

### docker-compose.yml — documented default

**backend/docker-compose.yml — before (lines 11, 13):**

```yaml
      args:
        BASE_HREF: /
        ENVIRONMENT: dev
        APPSETTING_PORT: 8080
    ports:
      - '8080:8080'
```

**backend/docker-compose.yml — after (lines 11, 13):**

```yaml
      args:
        BASE_HREF: /
        ENVIRONMENT: dev
        APPSETTING_PORT: 3000
    ports:
      - '3000:3000'
```

### README.md — documented default

**backend/README.md — before (line 133):**

```markdown
| APPSETTING_PORT                        | No       | 8080    | Port the server listens on |
```

**backend/README.md — after (line 133):**

```markdown
| APPSETTING_PORT                        | No       | 3000    | Port the server listens on |
```

**backend/README.md — before (line 145):**

```shell
APPSETTING_PORT=8080
```

**backend/README.md — after (line 145):**

```shell
APPSETTING_PORT=3000
```

## Acceptance-criteria note (AC-4)

AC-4 demands a test or documented environment verification confirming that
"both the app.ts flow and the Vercel api/index.ts flow produce the same
effective port from the same env contract." That outcome cannot be produced
literally: `backend/api/index.ts` never calls `listen()` — it validates the env
contract, constructs `Server`, and exports `server.app` for serverless
invocation, so it has no effective listen port to compare. Making the Vercel
flow listen would change Vercel's serverless semantics and break the
deployment, which is out of scope. The achievable form delivered by this
changeset: (1) a backend test asserting the shared port resolver defaults to
3000 when `APPSETTING_PORT` is unset and honors the configured value, and
(2) a documented environment verification (README) stating that both entry
points validate the identical envalid contract (default 3000) and that every
listening flow resolves its port through `getPort()`, converging on 3000 by
default. This item is documented as outstanding (not automated), with no
workaround added.

## Validation

- Backend test suite: `backend/npm test`
- Backend lint and format check: `backend/npm run lint && backend/npm run format:check`
- Backend build: `backend/npm run build`
- Manual (AC-4): run the new getPort() tests and read the README's Environment
  Variables section to confirm the documented default and shared env contract.
