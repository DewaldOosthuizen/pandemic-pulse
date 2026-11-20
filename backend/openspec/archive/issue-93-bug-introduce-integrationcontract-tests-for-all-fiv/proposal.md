## Overview

All five upstream integrations (disease.sh stats, disease.sh vaccines, newsapi.org, zenquotes.io, and boredapi.com/activity) are currently tested only via jest.mock, which verifies internal logic but cannot detect silent upstream schema changes. When a third-party API drifts — as boredapi.com did when it shut down — the application breaks in production with no CI signal. This proposal adds a `nock`-based contract test group per route file, backed by committed JSON fixtures under `src/app/__tests__/fixtures/`, plus a nightly workflow that runs the same tests against real endpoints to catch live schema drift early.

## Issues

### Issue 1
**File:** `src/app/__tests__/statsRoutes.test.ts`
**Problem:** No contract test group verifies the actual shape of the disease.sh `/v3/covid-19/all`, `/v3/covid-19/countries`, `/v3/covid-19/historical/:country`, and `/v3/covid-19/continents` responses. A field rename (e.g. `cases` → `totalCases`) would pass all existing mocked tests but break the live app.
**Fix:** Add a `describe('contract: upstream shape — stats')` block using `nock` to intercept `https://disease.sh` and replay the fixture at `src/app/__tests__/fixtures/disease-sh-all.json`. Assert that `res.body.payload` contains at minimum `cases`, `deaths`, and `recovered`. Mirror for the countries, historical, and continents endpoints using their respective fixtures.

### Issue 2
**File:** `src/app/__tests__/vaccineRoutes.test.ts`
**Problem:** The vaccine route calls `https://disease.sh/v3/covid-19/vaccine` but the test only mocks a hand-written `[{ vaccine: 'Pfizer', approved: true }]` stub. The actual API returns an object, not an array, so the mock already misrepresents the real schema.
**Fix:** Add a `describe('contract: upstream shape — vaccine')` block that intercepts `https://disease.sh/v3/covid-19/vaccine` with `nock` replaying `src/app/__tests__/fixtures/disease-sh-vaccine.json` (a recorded real response). Assert that `res.body.payload` contains the top-level fields the route passes through.

### Issue 3
**File:** `src/app/__tests__/newsRoutes.test.ts`
**Problem:** News contract tests assert only that `articles` is defined — there is no check on the shape of individual article objects (required fields: `title`, `url`, `publishedAt`). A newsapi.org response restructuring would still satisfy the existing mock.
**Fix:** Add a `describe('contract: upstream shape — news')` block using `nock` to intercept `https://newsapi.org` and replay `src/app/__tests__/fixtures/newsapi-search.json`. Assert that the first element of `res.body.payload.articles` contains `title`, `url`, and `publishedAt`.

### Issue 4
**File:** `src/app/__tests__/quoteRoutes.test.ts`
**Problem:** The quote route calls `https://zenquotes.io/api/quotes` but tests only verify `{ q, a }` object fields via hand-written mocks. No test validates that the fixture matches the real upstream shape.
**Fix:** Add a `describe('contract: upstream shape — quotes')` block using `nock` to intercept `https://zenquotes.io/api/quotes` and replay `src/app/__tests__/fixtures/zenquotes-quotes.json`. Assert that the route maps `q` to `text` and `a` to `author` in the response body.

### Issue 5
**File:** `src/app/__tests__/activityGeneratorRoutes.test.ts`
**Problem:** BoredAPI (`www.boredapi.com`) shut down and no contract test would have caught the regression before it reached production. The replacement (or any future activity API) needs a contract test.
**Fix:** Add a `describe('contract: upstream shape — activity')` block using `nock` to intercept `https://www.boredapi.com` and replay `src/app/__tests__/fixtures/boredapi-activity.json`. Assert that `res.body.payload` contains `activity` and `participants`.

### Issue 6
**File:** `package.json`
**Problem:** `nock` is not listed in `devDependencies`, so contract tests cannot be written.
**Fix:** Add `"nock": "^13.x"` to `devDependencies`.

### Issue 7
**File:** `src/app/__tests__/fixtures/disease-sh-all.json` (new file)
**Problem:** No fixtures directory or recorded response files exist.
**Fix:** Create fixture files for each upstream:
- `src/app/__tests__/fixtures/disease-sh-all.json` (new file)
- `src/app/__tests__/fixtures/disease-sh-vaccine.json` (new file)
- `src/app/__tests__/fixtures/newsapi-search.json` (new file)
- `src/app/__tests__/fixtures/zenquotes-quotes.json` (new file)
- `src/app/__tests__/fixtures/boredapi-activity.json` (new file)

Each file is a recorded real response (minimal, trimmed) committed to the repository.

### Issue 8
**File:** `.github/workflows/nightly-contract.yml` (new file)
**Problem:** There is no CI job that runs contract tests against live upstream APIs on a schedule to detect live schema drift.
**Fix:** Add a nightly workflow that runs `npm test -- --testPathPattern=contract` against the real endpoints (without `nock`) on a cron schedule (`0 3 * * *`).

### Issue 9
**File:** `README.md`
**Problem:** There is no documentation explaining how to update fixtures when upstream schemas change.
**Fix:** Add a "Updating Contract Test Fixtures" section to `README.md` describing how to re-record fixtures by temporarily removing nock interceptors and capturing live responses.
