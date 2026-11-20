# ADD-003 — Centralised Input Validation with ValidationError

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

Express populates `req.query` as `Record<string, string | string[] | ParsedQs | ParsedQs[] | undefined>`.
Without explicit validation, route handlers that used query parameters directly were
vulnerable to:

- **Open redirect / SSRF risk:** The `country`, `language`, and `type` parameters were
  concatenated directly into upstream API URLs. An attacker supplying `country=../../../../etc`
  or `language=en&foo=bar` could corrupt the upstream request or inject unexpected query
  strings.
- **Unhandled type errors:** Passing `undefined` or an array value where a string was
  expected caused runtime TypeScript errors deep inside route logic.
- **Inconsistent 400 vs 500 responses:** Without a validation boundary, upstream errors
  caused by bad input were surfaced as HTTP 502 (upstream failure) rather than HTTP 400
  (client error).

The validation logic was also scattered — `language` was checked in one route,
`participants` in another, and `country` was left unchecked.

---

## Decision

Introduce `src/app/utils/inputValidation.ts` with a family of typed validator functions:

```typescript
validateCountry(raw: unknown): string       // /^[a-zA-Z]{2,50}$/
validateDays(raw: unknown): number          // integer in [1, 3650]
validateLanguage(raw: unknown): string      // LANGUAGE_ALLOWLIST membership
validateParticipants(raw: unknown): number  // integer in [1, 8]
validateActivityType(raw: unknown): string  // ACTIVITY_TYPE_ALLOWLIST membership
```

All validators accept `unknown` (matching `req.query[param]`) and either return a
clean typed value or throw `ValidationError` — a named subclass of `Error`.

Route handlers wrap the validation call in a try/catch that maps `ValidationError`
to an HTTP 400 response and all other errors to HTTP 502/504:

```typescript
try {
  const country = validateCountry(req.query.country);
  // ... use country in upstream URL
} catch (err) {
  if (err instanceof ValidationError) {
    return res.status(400).json(ResourceHandler.returnError(err.message, err, 400));
  }
  return res.status(upstreamStatus(err)).json(ResourceHandler.returnError(...));
}
```

An allowlist (`LANGUAGE_ALLOWLIST`, `ACTIVITY_TYPE_ALLOWLIST`) is the source of truth
for valid values. This is defined once and referenced in both validation and documentation.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Express-validator middleware | Declarative validation via middleware chain | Rejected — adds a production dependency; the set of validated params is small and stable |
| Joi / Zod schema validation | Schema-first validation library | Rejected — appropriate for large input surfaces (request bodies with many fields); over-engineered for 1–3 query params per route |
| Inline validation in each route | Each handler checks its own params | Rejected — duplication, inconsistent allowlists, and no shared `ValidationError` type for catch discrimination |
| Centralised validator functions (chosen) | `unknown → T | throws ValidationError` | Accepted — zero dependencies, testable in isolation, type-safe, clear 400 vs 502 discrimination |

---

## Consequences

**Positive:**
- SSRF and open-redirect risk from query parameter injection is eliminated.
- HTTP 400 is returned for client errors; HTTP 502/504 for upstream failures —
  clients can distinguish their mistakes from backend failures.
- Allowlists (`LANGUAGE_ALLOWLIST`, `ACTIVITY_TYPE_ALLOWLIST`) are the single source
  of truth — adding a new language code requires one change in one file.
- Validators are pure functions — trivial to unit-test without starting Express.

**Negative / Trade-offs:**
- Each route handler must explicitly call the relevant validators. There is no
  automatic enforcement — a new route that skips validation will compile without warning.
  A future improvement would be a middleware factory (`validateQuery({ country: validateCountry })`)
  that applies validators before the handler runs.
- `validateDays` and `validateParticipants` hardcode their `min`/`max` defaults in the
  function signature. If different routes need different bounds, callers must pass
  explicit values — the defaults are not obviously discoverable from the call site.
