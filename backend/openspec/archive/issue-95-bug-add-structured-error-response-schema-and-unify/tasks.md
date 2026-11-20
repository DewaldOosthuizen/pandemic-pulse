# Tasks: Issue #95

## Type Definition

- [ ] Create `src/app/types/apiResponse.ts` and export `ApiResponse<T>` interface with fields: `status: number`, `message: string`, `payload?: T`, `error?: boolean`

## ResourceHandler Refactor

- [ ] Add `import { ApiResponse } from '../types/apiResponse'` to `resourceResponseHandler.ts`
- [ ] Change `returnError` return type to `ApiResponse<never>` and add `error: true` field to the returned object
- [ ] Change `returnSuccess` to a generic method `returnSuccess<T = unknown>(apiMessage: string, response: T): ApiResponse<T>` — remove the `JSON` parameter type
- [ ] Verify the returned objects in both methods satisfy the `ApiResponse<T>` shape (no extra/missing fields)

## Health Endpoint Fix

- [ ] In `src/app/routes/stats/statsRoutes.ts` line 22, replace `JSON.parse('{ "status": "up" }')` with the typed literal `{ status: 'up' }` and add the explicit generic `returnSuccess<{ status: string }>`

## Global Error Handler

- [ ] In `src/app/server.ts`, import `ApiResponse` from `./types/apiResponse`
- [ ] After `this.app.use(this.routes)` inside `registerRoutes()`, register a four-argument Express error handler `(err, req, res, next)` that logs the error via `log.error` and responds with `res.status(500).json<ApiResponse<never>>({ status: 500, message: 'An unexpected error occurred', error: true })`

## Tests

- [ ] Update all existing unit tests that assert on `ResourceHandler.returnError` output to expect `{ status: <n>, message: '...', error: true }`
- [ ] Update all existing unit tests that assert on `ResourceHandler.returnSuccess` output to expect `{ status: 200, message: '...', payload: <value> }` typed against `ApiResponse<T>`
- [ ] Add a unit test for the health endpoint asserting that the payload is `{ status: 'up' }` (not a JSON.parse result) and conforms to `ApiResponse<{ status: string }>`
- [ ] Add an integration/unit test for the global error handler: mount a route that throws, send a request, assert the response is HTTP 500 with body `{ status: 500, message: 'An unexpected error occurred', error: true }`

## Type Export (optional, future)

- [ ] Consider re-exporting `ApiResponse<T>` from a top-level `src/index.ts` barrel so the type can be consumed by the frontend package without coupling to the internal directory structure
