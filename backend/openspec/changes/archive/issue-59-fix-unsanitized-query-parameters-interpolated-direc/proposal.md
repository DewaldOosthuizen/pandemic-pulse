# Proposal: Fix unsanitized query parameters interpolated into upstream URLs

## Problem

Three route handlers construct upstream URLs by interpolating raw `req.query.*` values
without any validation or encoding. This exposes the server to Server-Side Request
Forgery (SSRF) and parameter-injection attacks.

### Affected locations

#### 1. statsRoutes.ts — line 102

```typescript
// BEFORE (line 102)
https.request(`${basePath}/v3/covid-19/historical/${req.query.country}?lastdays=${req.query.days}`,
```

`req.query.country` is dropped verbatim into the URL path. A payload such as
`?country=@attacker.internal/path` will cause Node.js to open a connection to
`attacker.internal`. `req.query.days` is interpolated into the query string with no
type check — a non-numeric value silently produces a malformed upstream URL.

#### 2. newsRoutes.ts — lines 107-113 (checkLanguage function)

```typescript
// BEFORE (lines 107-113)
function checkLanguage(url: string, language: any): string {
  if (language) {
    const sep = url.includes('?') ? '&' : '?';
    url += `${sep}language=${language}`;   // no allowlist, no encoding
  }
  return url;
}
```

`language` is appended without validation. An attacker can inject additional query
parameters (e.g. `language=en&apiKey=REPLACED`) or exploit NewsAPI's parameter
parsing.

Note: `checkKeywords` already applies `encodeURIComponent`; `checkPage` does not
validate `page` as a positive integer — included in the fix for consistency.

#### 3. activityGeneratorRoutes.ts — lines 15-23

```typescript
// BEFORE (lines 15-23)
if (req.query.participants) {
  url += `?participants=${req.query.participants}`;   // no type check
} else {
  url += `?participants=1`;
}

if (req.query.type) {
  url += `&type=${req.query.language}`;   // wrong variable AND no allowlist
}
```

`participants` is appended without numeric validation. The `type` branch
references `req.query.language` (a bug — it should be `req.query.type`) and
appends it without an allowlist check.

---

## Solution

### New utility module

Introduce `src/app/utils/inputValidation.ts` containing pure, testable validation
functions:

```typescript
// AFTER — src/app/utils/inputValidation.ts (new file)

export const LANGUAGE_ALLOWLIST = [
  'ar','de','en','es','fr','he','it','nl','no','pt','ru','sv','ud','zh'
];

export const ACTIVITY_TYPE_ALLOWLIST = [
  'education','recreational','social','diy','charity','cooking',
  'relaxation','music','busywork'
];

const COUNTRY_REGEX = /^[a-zA-Z]{2,50}$/;

export function validateCountry(raw: unknown): string {
  const value = String(raw ?? '').trim();
  if (!COUNTRY_REGEX.test(value)) {
    throw new ValidationError(`Invalid country parameter: "${value}"`);
  }
  return value;
}

export function validateDays(raw: unknown, min = 1, max = 3650): number {
  const n = parseInt(String(raw ?? ''), 10);
  if (isNaN(n) || n < min || n > max) {
    throw new ValidationError(`Invalid days parameter: "${raw}". Must be an integer between ${min} and ${max}.`);
  }
  return n;
}

export function validateLanguage(raw: unknown): string {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!LANGUAGE_ALLOWLIST.includes(value)) {
    throw new ValidationError(`Unsupported language code: "${value}". Allowed: ${LANGUAGE_ALLOWLIST.join(', ')}.`);
  }
  return value;
}

export function validateParticipants(raw: unknown, min = 1, max = 8): number {
  const n = parseInt(String(raw ?? '1'), 10);
  if (isNaN(n) || n < min || n > max) {
    throw new ValidationError(`Invalid participants parameter: "${raw}". Must be an integer between ${min} and ${max}.`);
  }
  return n;
}

export function validateActivityType(raw: unknown): string {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!ACTIVITY_TYPE_ALLOWLIST.includes(value)) {
    throw new ValidationError(`Unsupported activity type: "${value}". Allowed: ${ACTIVITY_TYPE_ALLOWLIST.join(', ')}.`);
  }
  return value;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
```

### statsRoutes.ts — /historical route (line 101-122)

```typescript
// AFTER — src/app/routes/stats/statsRoutes.ts
import { validateCountry, validateDays, ValidationError } from '../../utils/inputValidation';

router.get('/historical', (req, res) => {
  let country: string;
  let days: number;

  try {
    country = validateCountry(req.query.country);
    days    = validateDays(req.query.days);
  } catch (e) {
    if (e instanceof ValidationError) {
      return res.status(400).send(ResourceHandler.returnError(e.message, null));
    }
    throw e;
  }

  const url = `${basePath}/v3/covid-19/historical/${encodeURIComponent(country)}?lastdays=${days}`;
  https.request(url, (r: http.IncomingMessage): void => {
    // ... unchanged response handling ...
  }).end();
});
```

### newsRoutes.ts — checkLanguage and checkPage functions (lines 107-119)

```typescript
// AFTER — src/app/routes/news/newsRoutes.ts
import { validateLanguage, ValidationError, LANGUAGE_ALLOWLIST } from '../../utils/inputValidation';

// Replace checkLanguage (lines 107-113):
function checkLanguage(url: string, language: unknown): string {
  if (!language) return url;
  const validated = validateLanguage(language);   // throws ValidationError on bad input
  const sep = url.includes('?') ? '&' : '?';
  return url + `${sep}language=${encodeURIComponent(validated)}`;
}

// Replace checkPage (lines 115-119) — add positive integer guard:
function checkPage(url: string, page: unknown): string {
  const n = parseInt(String(page ?? '1'), 10);
  const safePage = (isNaN(n) || n < 1) ? 1 : n;
  const sep = url.includes('?') ? '&' : '?';
  return url + `${sep}page=${safePage}&pageSize=25`;
}

// In router.get('/search', ...) — wrap the helper calls:
router.get('/search', (req, res) => {
  let safeUrl = `/v2/everything`;
  try {
    safeUrl = checkKeywords(safeUrl, req.query.keyword);
    safeUrl = checkLanguage(safeUrl, req.query.language);
    safeUrl = checkPage(safeUrl, req.query.page);
  } catch (e) {
    if (e instanceof ValidationError) {
      return res.status(400).send(ResourceHandler.returnError(e.message, null));
    }
    throw e;
  }
  // ... rest unchanged ...
});
```

### activityGeneratorRoutes.ts — /generate route (lines 11-54)

```typescript
// AFTER — src/app/routes/activityGenerator/activityGeneratorRoutes.ts
import { validateParticipants, validateActivityType, ValidationError } from '../../utils/inputValidation';

router.get('/generate', (req, res) => {
  let participants: number;

  try {
    participants = validateParticipants(req.query.participants);
  } catch (e) {
    if (e instanceof ValidationError) {
      return res.status(400).send(ResourceHandler.returnError(e.message, null));
    }
    throw e;
  }

  let url = `/api/activity?participants=${participants}`;

  if (req.query.type) {
    try {
      const activityType = validateActivityType(req.query.type);   // fix: was req.query.language
      url += `&type=${encodeURIComponent(activityType)}`;
    } catch (e) {
      if (e instanceof ValidationError) {
        return res.status(400).send(ResourceHandler.returnError((e as ValidationError).message, null));
      }
      throw e;
    }
  }

  // ... rest unchanged ...
});
```

---

## Acceptance Criteria

- `country` validated against `/^[a-zA-Z]{2,50}$/`; invalid value returns HTTP 400.
- `days` validated as positive integer (1–3650); out-of-range or non-numeric returns HTTP 400.
- `language` validated against the 14-code ISO-639-1 allowlist; unknown code returns HTTP 400.
- `participants` validated as positive integer (1–8); invalid returns HTTP 400.
- `type` validated against the 9-value activity-type allowlist; invalid returns HTTP 400.
- `req.query.language` bug in activityGeneratorRoutes corrected to `req.query.type`.
- All validated string parameters encoded with `encodeURIComponent` before URL interpolation.
- Unit tests exist for every validator: valid input, boundary values, and invalid input.
- No raw `req.query.*` value is interpolated into any upstream URL without prior validation.
