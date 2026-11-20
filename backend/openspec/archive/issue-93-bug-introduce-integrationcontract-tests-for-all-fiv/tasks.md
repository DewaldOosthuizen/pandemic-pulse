# Tasks: Issue #93

## Dependencies

- [ ] Add `nock` (^13.x) to `devDependencies` in `package.json` and run `npm install`

## Fixtures

- [ ] Create `src/app/__tests__/fixtures/` directory
- [ ] Record and commit `src/app/__tests__/fixtures/disease-sh-all.json` (disease.sh `/v3/covid-19/all` response, trimmed to minimum required fields)
- [ ] Record and commit `src/app/__tests__/fixtures/disease-sh-vaccine.json` (disease.sh `/v3/covid-19/vaccine` response, trimmed)
- [ ] Record and commit `src/app/__tests__/fixtures/newsapi-search.json` (newsapi.org `/v2/everything` response, trimmed to `articles` array with one item containing `title`, `url`, `publishedAt`)
- [ ] Record and commit `src/app/__tests__/fixtures/zenquotes-quotes.json` (zenquotes.io `/api/quotes` response, single-item array with `q` and `a`)
- [ ] Record and commit `src/app/__tests__/fixtures/boredapi-activity.json` (boredapi.com `/api/activity` response containing `activity` and `participants`)

## Contract Tests

- [ ] Add `describe('contract: upstream shape — stats')` to `src/app/__tests__/statsRoutes.test.ts` using `nock` to intercept `https://disease.sh` with `disease-sh-all.json`; assert `res.body.payload` contains `cases`, `deaths`, `recovered`
- [ ] Extend stats contract group to cover `/v3/covid-19/countries` with array fixture; assert each element has `country` and `cases`
- [ ] Extend stats contract group to cover `/v3/covid-19/historical/:country` with fixture; assert `timeline.cases` is present
- [ ] Extend stats contract group to cover `/v3/covid-19/continents` with fixture; assert each element has `continent` and `cases`
- [ ] Add `describe('contract: upstream shape — vaccine')` to `src/app/__tests__/vaccineRoutes.test.ts` using `nock` to intercept `https://disease.sh/v3/covid-19/vaccine` with `disease-sh-vaccine.json`; assert `res.body.payload` is defined and contains top-level response fields
- [ ] Add `describe('contract: upstream shape — news')` to `src/app/__tests__/newsRoutes.test.ts` using `nock` to intercept `https://newsapi.org` with `newsapi-search.json`; assert `res.body.payload.articles[0]` has `title`, `url`, `publishedAt`
- [ ] Add `describe('contract: upstream shape — quotes')` to `src/app/__tests__/quoteRoutes.test.ts` using `nock` to intercept `https://zenquotes.io` with `zenquotes-quotes.json`; assert route maps `q` → `text` and `a` → `author`
- [ ] Add `describe('contract: upstream shape — activity')` to `src/app/__tests__/activityGeneratorRoutes.test.ts` using `nock` to intercept `https://www.boredapi.com` with `boredapi-activity.json`; assert `res.body.payload` contains `activity` and `participants`
- [ ] Ensure all nock interceptors call `nock.cleanAll()` in `afterEach` to prevent cross-test pollution

## CI

- [ ] Create `.github/workflows/nightly-contract.yml` with a cron trigger (`0 3 * * *`) that runs `npm test -- --testPathPattern=contract` without `nock` interceptors enabled (use an env flag `CONTRACT_LIVE=true` to skip nock setup)
- [ ] Verify the existing `.github/workflows/node.js.yml` CI job still passes with the new contract tests (nock-intercepted, offline-safe)

## Documentation

- [ ] Add a "Updating Contract Test Fixtures" section to `README.md` explaining how to re-record fixtures: set `CONTRACT_RECORD=true`, run the test suite, and commit the updated JSON files under `src/app/__tests__/fixtures/`
