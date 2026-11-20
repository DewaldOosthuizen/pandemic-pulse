# ADD-006 — SAFE_KEYS Allowlist for Startup Debug Logging

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

During development and production debugging it is useful to log the effective
configuration at server startup so that environment variable misconfigurations
can be diagnosed without attaching a debugger. However, `dotenv` loads the entire
`.env` file into `process.env`, which includes `APPSETTING_NEWS_API_KEY` and any
future secrets.

A naive implementation that logs `this.config.parsed` at startup would emit all
loaded values — including secrets — to the application log. Depending on the logging
backend (stdout collected by Azure Monitor, log aggregation services, or CI output),
this creates a credential leak risk.

---

## Decision

In `server.ts`, startup config logging is guarded by `APPSETTING_DEBUG` and filtered
through an explicit `SAFE_KEYS` allowlist before any values are written to the log:

```typescript
if (process.env.APPSETTING_DEBUG) {
  const SAFE_KEYS = ['APPSETTING_PORT', 'APPSETTING_ENABLE_CORS', 'APPSETTING_DEBUG'];
  const safeConfig = Object.fromEntries(
    Object.entries(this.config.parsed ?? {}).filter(([k]) => SAFE_KEYS.includes(k))
  );
  log.info(() => `App started with debugging enabled: ${JSON.stringify(safeConfig)}`);
}
```

Only the three keys in `SAFE_KEYS` are logged. `APPSETTING_NEWS_API_KEY`,
`APPSETTING_CORS_ORIGINS`, and any other keys that might be added in future are
excluded by default.

The allowlist is defined inline in `server.ts` as a `const` array rather than an
exported constant, to make its scope and intent immediately visible without requiring
a separate module import.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Log all parsed config | `log.info(JSON.stringify(this.config.parsed))` | Rejected — leaks `APPSETTING_NEWS_API_KEY` and any future secrets to log backends |
| Log no config at all | Remove startup logging | Rejected — startup config logging is a useful diagnostic tool; removing it makes deployment misconfigurations harder to detect |
| Denylist (exclude known secrets) | Log everything except a list of known secret keys | Rejected — denylist grows stale as new secrets are added; any omission is a leak. Allowlist is safer by default |
| Allowlist (chosen) | Log only explicitly safe keys | Accepted — safe by default; adding a new secret requires no changes here; adding a new safe key is a deliberate, visible action |

---

## Consequences

**Positive:**
- Secrets are never logged, regardless of which environment variables are present in
  `.env` — even if a new secret key is added without updating this file.
- The three safe keys provide enough context to diagnose the most common deployment
  issues (wrong port, CORS not enabled, debug mode off).
- The allowlist is co-located with the logging call — intent is immediately obvious to
  a reviewer.

**Negative / Trade-offs:**
- `SAFE_KEYS` is a hardcoded inline array. If a developer wants to log a new safe
  configuration key they must edit `server.ts`. This is intentional friction, but it
  may be forgotten during a quick change. A comment in `server.ts` documents this
  explicitly.
- `APPSETTING_CORS_ORIGINS` is not in `SAFE_KEYS` even though it contains no secrets.
  If CORS misconfiguration is a frequent support issue, adding it to the allowlist
  would be appropriate.
