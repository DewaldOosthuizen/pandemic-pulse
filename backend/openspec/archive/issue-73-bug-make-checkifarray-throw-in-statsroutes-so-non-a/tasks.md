# Tasks: Issue 73 — Make checkIfArray Throw So Non-Array Upstream Responses Return 502

## Source Changes

- [ ] Rename `checkIfArray` to `assertArray` and add a `context: string` parameter
      (file: `src/app/routes/stats/statsRoutes.ts`, lines 119-123)
- [ ] Change the function signature to use `unknown` instead of `any` and add the
      TypeScript assertion return type `asserts data is unknown[]`
      (file: `src/app/routes/stats/statsRoutes.ts`)
- [ ] Add `throw new Error(...)` inside `assertArray` after the `log.error` call
      (file: `src/app/routes/stats/statsRoutes.ts`)
- [ ] Update the `/country` call site from `checkIfArray(body)` to
      `assertArray(body, '/country')` (file: `src/app/routes/stats/statsRoutes.ts`, line 55)
- [ ] Update the `/historical` call site from `checkIfArray(body)` to
      `assertArray(body, '/historical')` (file: `src/app/routes/stats/statsRoutes.ts`, line 87)
- [ ] Update the `/continents` call site from `checkIfArray(body)` to
      `assertArray(body, '/continents')` (file: `src/app/routes/stats/statsRoutes.ts`, line 105)

## Test Changes

- [ ] Rename the `/country` non-array test from "returns 200 even when upstream body is not
      an array (checkIfArray only logs)" to "returns 502 when upstream body is not an array"
      (file: `src/app/__tests__/statsRoutes.test.ts`, lines 60-65)
- [ ] Change the `/country` non-array test assertion from `toBe(200)` to `toBe(502)`
      (file: `src/app/__tests__/statsRoutes.test.ts`, line 64)
- [ ] Remove the comment "// checkIfArray logs but does NOT throw — route still returns 200"
      from the `/country` non-array test
      (file: `src/app/__tests__/statsRoutes.test.ts`, line 63)
- [ ] Rename the `/historical` non-array test from "returns 200 even when upstream body is not
      an array (checkIfArray only logs)" to "returns 502 when upstream body is not an array"
      (file: `src/app/__tests__/statsRoutes.test.ts`, lines 83-87)
- [ ] Change the `/historical` non-array test assertion from `toBe(200)` to `toBe(502)`
      (file: `src/app/__tests__/statsRoutes.test.ts`, line 86)
- [ ] Rename the `/continents` non-array test from "returns 200 even when upstream body is not
      an array (checkIfArray only logs)" to "returns 502 when upstream body is not an array"
      (file: `src/app/__tests__/statsRoutes.test.ts`, lines 117-121)
- [ ] Change the `/continents` non-array test assertion from `toBe(200)` to `toBe(502)`
      (file: `src/app/__tests__/statsRoutes.test.ts`, line 120)

## Verification

- [ ] Run `npm test` and confirm all existing 200/504 tests pass without regression
- [ ] Confirm the three updated non-array tests now assert and pass with status 502
- [ ] Confirm TypeScript compilation passes (`npm run build` or `npx tsc --noEmit`)
