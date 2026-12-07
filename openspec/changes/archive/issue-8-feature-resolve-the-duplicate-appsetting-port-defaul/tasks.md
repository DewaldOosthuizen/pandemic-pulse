# Tasks: Issue #8 — Resolve the duplicate APPSETTING_PORT default

## Design & implementation

- [ ] Add `backend/src/app/port.ts` exporting `PORT_DEFAULT = 3000` (single
      source-of-truth default) and `getPort()` which returns
      `Number(process.env.APPSETTING_PORT)` or `PORT_DEFAULT` when the variable
      is unset/empty, and throws on a non-numeric value outside the valid port
      range (0-65535).
- [ ] Update `backend/src/app/server.ts`: import `getPort` from `./port` and
      replace line 87 `const port = process.env.APPSETTING_PORT ?? 8080;` with
      `const port = getPort();`, removing the `?? 8080` fallback (AC-2).
- [ ] Confirm `backend/src/app/app.ts` (line 6) and
      `backend/api/index.ts` (line 8) keep `APPSETTING_PORT: port({ default: 3000 })`
      as the env-contract declarations and are unchanged (AC-1, AC-3).

## Tests

- [ ] Add `backend/src/app/__tests__/port.test.ts` covering:
      (1) `getPort()` returns 3000 when `APPSETTING_PORT` is unset; (2)
      `getPort()` returns the configured value (e.g. 9000) when
      `APPSETTING_PORT` is set; (3) `getPort()` throws on a non-numeric input.
- [ ] Confirm the new suite runs under `backend/npm test` and no existing test
      fails.

## Documentation & configuration

- [ ] Update `backend/docker-compose.yml`: build arg
      `APPSETTING_PORT: 8080` (line 11) → `3000`; port mapping
      `'8080:8080'` (line 13) → `'3000:3000'`.
- [ ] Update `backend/README.md`: table default `8080` (line 133) → `3000`, and
      example `.env` `APPSETTING_PORT=8080` (line 145) → `APPSETTING_PORT=3000`.

## Verification

- [ ] All existing and new tests pass locally (backend: npm test)
- [ ] Document the environment verification in `backend/README.md`: a note in the
      Environment Variables section stating that both entry points (app.ts and
      api/index.ts) validate the identical envalid contract (default 3000) and
      that every listening flow resolves its port through `getPort()`,
      converging on 3000 by default.
