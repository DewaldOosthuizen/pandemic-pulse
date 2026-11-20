# Fix: `process.env.DUBUG` Typo in ResourceHandler Silently Disables All Debug Logging

## Overview

`src/app/resource-response-handling/resourceResponseHandler.ts` reads
`process.env.DUBUG` (missing the letter 'E') instead of
`process.env.APPSETTING_DEBUG`. Because the misspelled variable is never set,
both `if (process.env.DUBUG)` branches are permanently falsy. This means that
setting `APPSETTING_DEBUG=true` in the `.env` file produces no additional
output from `ResourceHandler` — a silent failure that makes production
debugging significantly harder. A secondary bug in the same file calls
`log.error(...)` for a successful response, meaning debug-mode success payloads
would appear at ERROR level in the logs.

Additionally, `src/app/app.ts` contains a `cleanEnv` block that is fully
commented out, leaving no startup-time validation of environment variable names.
Uncommenting and extending it to include `APPSETTING_DEBUG` will catch future
typos at startup rather than at runtime.

---

## Issues

### Issue 1 — Misspelled env-var name `DUBUG` in `returnError`

**File:** `src/app/resource-response-handling/resourceResponseHandler.ts` (line 7)

**Problem:** `process.env.DUBUG` is always `undefined`. The detailed error
message (including `apiMessage`) is never logged even when debug mode is
enabled via `APPSETTING_DEBUG=true`.

**Fix:**
```ts
// Before (line 7)
if (process.env.DUBUG) {
  log.error(() => `Following error occurred during request -> ${apiMessage}`, error);
} else {
  log.error(() => `Following error occurred during request  `, error);
}

// After
if (process.env.APPSETTING_DEBUG) {
  log.error(() => `Following error occurred during request -> ${apiMessage}`, error);
} else {
  log.error(() => `Following error occurred during request`, error);
}
```

---

### Issue 2 — Misspelled env-var name `DUBUG` in `returnSuccess`

**File:** `src/app/resource-response-handling/resourceResponseHandler.ts` (line 16)

**Problem:** Same typo as Issue 1. The verbose success payload is never logged.

**Fix:**
```ts
// Before (line 16)
if (process.env.DUBUG) {
  log.error(() => `Request response -> ${apiMessage}: ${JSON.stringify(response)}`);
} else {
  log.info(() => `Request response : ${apiMessage}`);
}

// After
if (process.env.APPSETTING_DEBUG) {
  log.info(() => `Request response -> ${apiMessage}: ${JSON.stringify(response)}`);
} else {
  log.info(() => `Request response: ${apiMessage}`);
}
```

---

### Issue 3 — `log.error` called on a successful response path

**File:** `src/app/resource-response-handling/resourceResponseHandler.ts` (line 17)

**Problem:** Inside `returnSuccess`, the debug branch calls `log.error(...)`.
If the env-var typo is fixed but this call is not, success payloads will appear
as ERROR-level log lines, polluting error dashboards and alerting pipelines.

**Fix:** Change `log.error` to `log.info` in the debug branch of
`returnSuccess` (covered in the snippet in Issue 2 above).

---

### Issue 4 — `cleanEnv` block is commented out in `app.ts`

**File:** `src/app/app.ts` (lines 7–11)

**Problem:** The `envalid` package is imported and a `cleanEnv` block was
written but then commented out entirely. Without it, any misspelled environment
variable name (such as `DUBUG`) is silently ignored at startup. Enabling
`cleanEnv` with a strict schema gives immediate feedback when an expected
variable is absent or misnamed.

**Fix:**
```ts
// Before (lines 7–11)
// cleanEnv(process.env, {
//   APPSETTING_NEWS_API_KEY: str(),
//   port: port(),
//   APPSETTING_ENABLE_CORS: str()
// });

// After
cleanEnv(process.env, {
  APPSETTING_NEWS_API_KEY: str({ default: '' }),
  APPSETTING_PORT: port({ default: 3000 }),
  APPSETTING_ENABLE_CORS: str({ default: 'false' }),
  APPSETTING_DEBUG: str({ default: 'false' }),
});
```

Note: use `default` values for optional variables so that the app can still
start without every variable being mandatory; the main goal is to document and
validate the known set of variable names at startup.
