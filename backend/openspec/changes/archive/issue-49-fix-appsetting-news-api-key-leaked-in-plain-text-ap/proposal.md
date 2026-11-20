# Fix: APPSETTING_NEWS_API_KEY Leaked in Plain-Text Application Logs

## Overview

On every `/news/search` request the route handler in
`src/app/routes/news/newsRoutes.ts` emits the full upstream URL — including the
`apiKey` query parameter — via `log.info`. This means the live value of the
`APPSETTING_NEWS_API_KEY` environment variable is written in clear text to every
logging back-end wired to the process (stdout, Azure App Service log stream,
Morgan, etc.). Azure App Service logs are retained and downloadable; this is a
realistic exfiltration vector. The fix separates the safe display URL from the
real request URL so the key never appears in any log line at INFO or higher.

---

## Issues

### Issue 1 — API key emitted via log.info on every search request

**File:** `src/app/routes/news/newsRoutes.ts` (lines 16–31)

**Problem:**
The `url` variable is built with the `apiKey` parameter first (line 16), then
passed unchanged to both `encodeURI(url)` for the HTTPS request options (line 23)
and `log.info` (line 31). Any consumer of the log stream — human operator,
SIEM, or third-party log aggregator — receives the raw secret on every request.

```typescript
// Before — lines 16–31

// url is built with the secret as the very first query parameter
let url = `/v2/everything?apiKey=${process.env.APPSETTING_NEWS_API_KEY}`;
url = checkKeywords(url, req.query.keyword);
url = checkLanguage(url, req.query.language);
url = checkPage(url, req.query.page);

const options = {
  hostname: basePath,
  path: encodeURI(url),   // contains the real key
  ...
};

// The full url — including apiKey=<secret> — is logged here
log.info(() => `URL for news search: ${basePath}${url}`);
```

**Fix:**
Build the safe portion of the URL first (without the key), log that, then
append the key only for the actual HTTPS request options. The key never touches
any log path.

```typescript
// After

// 1. Build the safe (loggable) URL first — no key
let safeUrl = `/v2/everything`;
safeUrl = checkKeywords(safeUrl, req.query.keyword);
safeUrl = checkLanguage(safeUrl, req.query.language);
safeUrl = checkPage(safeUrl, req.query.page);

// 2. Append key only for the real upstream request
const requestUrl = safeUrl + `&apiKey=${process.env.APPSETTING_NEWS_API_KEY}`;

const options = {
  hostname: basePath,
  path: encodeURI(requestUrl),  // key present only here
  method: 'GET',
  headers: {
    'User-Agent': 'Node.js',
    'Accept': 'application/json',
  }
};

// 3. Log only the safe portion — no key visible
log.info(() => `URL for news search: ${basePath}${safeUrl}`);
```

> Note: the `checkKeywords`, `checkLanguage`, and `checkPage` helper functions
> currently receive the partially-built URL and append their respective
> parameters with `&`. The helpers must continue to work correctly when the
> initial URL has no existing query parameters (i.e. no leading `?`). Adjust
> the helpers to prepend `?` on the first parameter and `&` on subsequent ones,
> or restructure the URL building to always start with `?q=...` before passing
> to the helpers — whichever approach keeps the helpers clean and the URL
> well-formed.

---

### Issue 2 — No test coverage for the log-redaction behaviour

**File:** `src/app/routes/news/newsRoutes.test.ts` (new file)

**Problem:**
There is currently no test suite for `newsRoutes.ts`. Without an automated
assertion that the logged URL never contains the key value, the fix can
silently regress in future refactors.

**Fix:**
Add a Jest (or Vitest) unit test that:
1. Sets `process.env.APPSETTING_NEWS_API_KEY` to a known sentinel value.
2. Triggers the route handler via a mock `https.request`.
3. Captures the argument passed to `log.info`.
4. Asserts the captured string does NOT contain the sentinel key value.
5. Asserts the upstream request path DOES contain `apiKey=<sentinel>`.

```typescript
// src/app/routes/news/newsRoutes.test.ts (skeleton)

import * as https from 'https';

const MOCK_API_KEY = 'TEST_SECRET_KEY_12345';

beforeEach(() => {
  process.env.APPSETTING_NEWS_API_KEY = MOCK_API_KEY;
});

it('does not log the API key', async () => {
  const loggedMessages: string[] = [];
  // spy on log.info and collect messages ...

  // invoke the route handler ...

  const containsKey = loggedMessages.some(m => m.includes(MOCK_API_KEY));
  expect(containsKey).toBe(false);
});

it('sends the API key in the upstream request path', async () => {
  // capture the path argument passed to https.request
  // assert path includes `apiKey=TEST_SECRET_KEY_12345`
});
```

---

## Key Rotation Reminder

After the fix is deployed, the existing value of `APPSETTING_NEWS_API_KEY`
**must be rotated** via the NewsAPI dashboard and updated in the Azure App
Service configuration. All previously emitted log lines that contain the old
key should be treated as compromised.
