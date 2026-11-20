## Overview

`newsRoutes.ts` contains two inline helpers — `checkKeywords` and `checkPage` — that handle
user-supplied query parameters before forwarding them to the upstream NewsAPI. Neither helper
enforces any boundary: `checkKeywords` appends an unbounded, untrimmed string directly into the
upstream URL, and `checkPage` silently clamps values below 1 to 1 but imposes no upper limit.
Neither helper is wired through the shared `ValidationError` / HTTP-400 response path that
`checkLanguage` already uses. The fix promotes both helpers into the shared
`src/app/utils/inputValidation.ts` validator module (following the pattern of `validateLanguage`
and `validateCountry`), wires them into the route with proper 400 error handling, and adds the
missing boundary and adversarial test cases to `newsRoutes.test.ts`.

## Issues

### Issue 1

**File:** `src/app/utils/inputValidation.ts`

**Problem:** No `validateKeyword` or `validatePage` validators exist. The file already exports a
clean, consistent validator pattern (`toStringValue` normalisation → constraint check → throw
`ValidationError`) used by `validateLanguage`, `validateCountry`, `validateDays`, and
`validateParticipants`, but the two news-specific parameters are not covered.

**Fix:** Add the following two exported functions immediately after `validateLanguage` (line 56):

```typescript
// Before — nothing exists between validateLanguage (line 50-56) and validateParticipants (line 58)

// After — insert two new validators
/**
 * Validates a free-text search keyword for NewsAPI.
 * Returns the trimmed keyword, or an empty string when omitted.
 * Throws {@link ValidationError} when the keyword exceeds `maxLength` characters.
 *
 * @param raw       - Raw value from req.query.
 * @param maxLength - Maximum allowed length (default: 200).
 */
export function validateKeyword(raw: unknown, maxLength = 200): string {
  const value = toStringValue(raw).trim();
  if (value.length > maxLength) {
    throw new ValidationError(
      `Invalid keyword parameter: exceeds maximum length of ${maxLength} characters.`
    );
  }
  return value;
}

/**
 * Validates a page number for NewsAPI pagination.
 * Throws {@link ValidationError} for non-numeric input, values below 1, or values above 100.
 * A missing/undefined value defaults to page 1.
 *
 * @param raw - Raw value from req.query.
 */
export function validatePage(raw: unknown): number {
  if (raw === undefined || raw === null || toStringValue(raw).trim() === '') {
    return 1;
  }
  const n = parseInt(toStringValue(raw), 10);
  if (isNaN(n)) {
    throw new ValidationError(`Invalid page parameter: "${toStringValue(raw)}" is not a number.`);
  }
  if (n < 1) {
    throw new ValidationError(`Invalid page parameter: "${n}" is below the minimum value of 1.`);
  }
  if (n > 100) {
    throw new ValidationError(`Invalid page parameter: "${n}" exceeds the maximum value of 100.`);
  }
  return n;
}
```

### Issue 2

**File:** `src/app/routes/news/newsRoutes.ts`

**Problem:** `checkKeywords` (lines 77-83) and `checkPage` (lines 94-100) are inline helpers that
bypass the shared `ValidationError`/HTTP-400 path. `checkKeywords` accepts any string of any
length. `checkPage` silently clamps bad values rather than rejecting them. Neither is imported
from or tested via the shared validation module.

**Fix:** Replace `checkKeywords` and `checkPage` with calls to the new `validateKeyword` and
`validatePage` validators from `inputValidation.ts`. Wrap both in the same `try/catch` block
already used for `checkLanguage` so invalid inputs return HTTP 400. Delete the two inline helpers.

```typescript
// Before (lines 7, 45, 54, 77-100)
import { validateLanguage, ValidationError } from '../../utils/inputValidation';
// ...
safeUrl = checkKeywords(safeUrl, req.query.keyword);
// ...
safeUrl = checkPage(safeUrl, req.query.page);
// ...
function checkKeywords(url: string, keyword: QueryValue): string { ... }
function checkPage(url: string, page: QueryValue): string { ... }

// After
import { validateKeyword, validateLanguage, validatePage, ValidationError } from '../../utils/inputValidation';
// ...
try {
  const keyword = validateKeyword(req.query.keyword);
  if (keyword) {
    safeUrl += `?q=${encodeURIComponent(keyword)}`;
  }
  safeUrl = checkLanguage(safeUrl, req.query.language);
  const page = validatePage(req.query.page);
  const sep = safeUrl.includes('?') ? '&' : '?';
  safeUrl += `${sep}page=${page}&pageSize=25`;
} catch (e) {
  if (e instanceof ValidationError) {
    return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));
  }
  throw e;
}
// checkKeywords and checkPage functions removed entirely
```

### Issue 3

**File:** `src/app/__tests__/newsRoutes.test.ts`

**Problem:** The existing `GET /news/search - input validation` describe block (line 94-100) only
covers the `language` parameter. There are no boundary or adversarial test cases for `keyword`
(empty, oversized) or `page` (non-numeric, below 1, above 100). Without these tests, the new
validators have no coverage and the acceptance criteria for 100% branch coverage cannot be met.

**Fix:** Add a new describe block `GET /news/search - keyword and page validation` containing the
following test cases (no mock setup needed for 400 paths since the route returns before calling
`getJson`):

```typescript
describe('GET /news/search - keyword and page validation', () => {
  afterEach(() => jest.clearAllMocks());

  it('returns 200 with an empty keyword (omitted)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search');
    expect(res.status).toBe(200);
  });

  it('returns 400 when keyword exceeds 200 characters', async () => {
    const longKeyword = 'a'.repeat(201);
    const res = await request(app).get(`/news/search?keyword=${longKeyword}`);
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page is non-numeric', async () => {
    const res = await request(app).get('/news/search?page=abc');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page is less than 1', async () => {
    const res = await request(app).get('/news/search?page=0');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page is negative', async () => {
    const res = await request(app).get('/news/search?page=-5');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 400 when page exceeds 100', async () => {
    const res = await request(app).get('/news/search?page=101');
    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  it('returns 200 for page at the upper boundary (100)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const res = await request(app).get('/news/search?page=100');
    expect(res.status).toBe(200);
  });

  it('returns 200 for keyword at the boundary (exactly 200 characters)', async () => {
    const payload = { articles: [{ title: 'news' }] };
    mockGetJson.mockResolvedValueOnce({ statusCode: 200, body: payload });
    const keyword = 'a'.repeat(200);
    const res = await request(app).get(`/news/search?keyword=${keyword}`);
    expect(res.status).toBe(200);
  });
});
```
