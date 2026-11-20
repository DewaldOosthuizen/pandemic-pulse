# Tasks: BUG Fix ResourceHandler.returnError hardcodes status 500

## Core Fix — ResourceHandler

- [ ] Add optional `httpStatus: number = 500` parameter to `returnError` signature (file: `src/app/resource-response-handling/resourceResponseHandler.ts`, line 5)
- [ ] Replace the hardcoded `500` literal in the return statement with `httpStatus` (file: `src/app/resource-response-handling/resourceResponseHandler.ts`, line 12)

## Call Site Updates — newsRoutes.ts

- [ ] Pass `400` as third argument to `returnError` in the language validation catch block (file: `src/app/routes/news/newsRoutes.ts`, line 21)
- [ ] Pass `status` as third argument to `returnError` in the upstream catch block (file: `src/app/routes/news/newsRoutes.ts`, line 42)
- [ ] Confirm the `res.status(500).send(ResourceHandler.returnError(...))` call on line 37 requires no change (HTTP 500 aligns with the default)

## Call Site Updates — statsRoutes.ts

- [ ] Pass `400` as third argument to `returnError` in the `/historical` validation catch block (file: `src/app/routes/stats/statsRoutes.ts`, line 80)
- [ ] Pass `status` as third argument to `returnError` in the `/all` catch block (file: `src/app/routes/stats/statsRoutes.ts`, line 41)
- [ ] Pass `status` as third argument to `returnError` in the `/country` catch block (file: `src/app/routes/stats/statsRoutes.ts`, line 60)
- [ ] Pass `status` as third argument to `returnError` in the `/historical` upstream catch block (file: `src/app/routes/stats/statsRoutes.ts`, line 92)
- [ ] Pass `status` as third argument to `returnError` in the `/continents` catch block (file: `src/app/routes/stats/statsRoutes.ts`, line 110)

## Call Site Updates — vaccineRoutes.ts

- [ ] Pass `status` as third argument to `returnError` in the `/vaccines` catch block (file: `src/app/routes/vaccine/vaccineRoutes.ts`, line 18)

## Call Site Updates — activityGeneratorRoutes.ts

- [ ] Pass `400` as third argument to `returnError` in the first participants validation catch block (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`, line 18)
- [ ] Pass `400` as third argument to `returnError` in the second activityType validation catch block (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`, line 31)
- [ ] Pass `status` as third argument to `returnError` in the upstream catch block (file: `src/app/routes/activityGenerator/activityGeneratorRoutes.ts`, line 44)

## Call Site Updates — quoteRoutes.ts

- [ ] Pass `502` as third argument to `returnError` in the `/inspirational-quotes` catch block (file: `src/app/routes/quotes/quoteRoutes.ts`, line 28)

## Tests — ResourceHandler unit tests

- [ ] Rename existing test to "defaults to status 500 when no httpStatus is provided" to reflect new default semantics (file: `src/app/__tests__/resourceResponseHandler.test.ts`, line 15)
- [ ] Add test: `returnError` reflects 400 in body when `httpStatus = 400` is passed (file: `src/app/__tests__/resourceResponseHandler.test.ts`)
- [ ] Add test: `returnError` reflects 502 in body when `httpStatus = 502` is passed (file: `src/app/__tests__/resourceResponseHandler.test.ts`)
- [ ] Add test: `returnError` reflects 504 in body when `httpStatus = 504` is passed (file: `src/app/__tests__/resourceResponseHandler.test.ts`)

## Tests — newsRoutes.test.ts

- [ ] Assert `res.body.status` equals `504` in the timeout error test (file: `src/app/__tests__/newsRoutes.test.ts`, line 25)
- [ ] Assert `res.body.status` equals `502` in the connection refused error test (file: `src/app/__tests__/newsRoutes.test.ts`, line 31)
- [ ] Assert `res.body.status` equals `502` in the JSON parse error test (file: `src/app/__tests__/newsRoutes.test.ts`, line 37)
- [ ] Assert `res.body.status` equals `500` in the no-articles test (file: `src/app/__tests__/newsRoutes.test.ts`, line 43)
- [ ] Add a test asserting `res.body.status` equals `400` when an invalid language query param is sent (file: `src/app/__tests__/newsRoutes.test.ts`)

## Tests — statsRoutes.test.ts

- [ ] Assert `res.body.status` equals `400` in every validation-failure test (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Assert `res.body.status` equals `504` in every timeout-error test (file: `src/app/__tests__/statsRoutes.test.ts`)
- [ ] Assert `res.body.status` equals `502` in every gateway-error test (file: `src/app/__tests__/statsRoutes.test.ts`)

## Tests — vaccineRoutes.test.ts

- [ ] Assert `res.body.status` equals `504` in the timeout-error test (file: `src/app/__tests__/vaccineRoutes.test.ts`)
- [ ] Assert `res.body.status` equals `502` in the gateway-error test (file: `src/app/__tests__/vaccineRoutes.test.ts`)

## Tests — activityGeneratorRoutes.test.ts

- [ ] Assert `res.body.status` equals `400` in participants validation-failure tests (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Assert `res.body.status` equals `400` in activityType validation-failure tests (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Assert `res.body.status` equals `504` in the timeout-error test (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)
- [ ] Assert `res.body.status` equals `502` in the gateway-error test (file: `src/app/__tests__/activityGeneratorRoutes.test.ts`)

## Tests — quoteRoutes.test.ts

- [ ] Assert `res.body.status` equals `502` in the quote-fetch error test (file: `src/app/__tests__/quoteRoutes.test.ts`)

## Verification

- [ ] Run `npm test` — all tests must pass with no new failures
- [ ] Confirm no call site passes a status argument inconsistent with its `res.status()` call
