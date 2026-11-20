# ADD-007 — Pin nock to v13: Reject nock v14 msw Interceptor Backend

| Field      | Value                        |
|------------|------------------------------|
| Status     | Accepted                     |
| Date       | 2025-06-02                   |
| Author     | Dewald Oosthuizen            |

---

## Context

Contract tests in `src/app/__tests__/*.contract.test.ts` use
[nock](https://github.com/nock/nock) to intercept outbound `https.get` calls and
replay pre-recorded upstream API responses from fixture files in
`src/app/__tests__/fixtures/`.

nock 14 (released in 2024) replaced its internal interception mechanism with
[`@mswjs/interceptors`](https://github.com/mswjs/interceptors). Unlike nock 13,
which directly monkey-patched Node.js's built-in `https` module at the
`ClientRequest` level, nock 14's `@mswjs/interceptors` backend uses a class-based
lifecycle (`apply()` / `dispose()`) to register its patches.

When Jest runs multiple test files sequentially in the same OS process
(`maxWorkers: 1` or the default single-worker mode), each test file gets a fresh
require cache — including a fresh `nock` instance. Each new `nock` instance calls
`apply()` on its `@mswjs/interceptors` instance when activated. However, the
previous file's nock instance's `dispose()` does not run before the next file's
`apply()`, because Jest's `afterAll` teardown is not synchronised with the next
file's module initialisation.

The result is two overlapping interceptor layers patched onto the same global
`https` module. The second layer receives a response object from the first layer's
interception chain, not a real Node.js `IncomingMessage`. Processing that object
through the second layer's response pipeline throws:

```
TypeError: Cannot convert undefined or null to object
```

This error surfaced consistently: the first test file (`quoteRoutes.contract`) passed
because it ran with a clean interceptor state. Every subsequent file failed. The tests
passed in isolation (`--testPathPattern=<single file>`) because isolation means only
one interceptor layer is ever active.

The failure was confirmed to be a nock 14 + Jest interaction: a standalone Node.js
script exercising the same nock intercept pattern with two sequential `https.get`
calls worked correctly.

---

## Decision

Pin nock to v13 (`"nock": "13.5.6"` in `package.json`).

nock 13 patches `https.ClientRequest` directly at the prototype level. Jest's module
registry gives each test file a separate `nock` module instance, but they all share
the same `https` module (Node built-ins are not re-required per file). Because nock 13
stores its interceptors in a module-level array on the shared `nock` singleton
(not on a per-instance object), there is no double-patching problem. `nock.cleanAll()`
in `afterEach` resets the interceptor list cleanly for the next test.

The public API of nock 13 is identical to nock 14 for the patterns used in this
project (`nock(host).get(path).reply(status, body)`). No test changes are required
beyond the version pin.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Upgrade to nock 14, add `globalSetup` teardown | Call `nock.restore()` in Jest `globalTeardown` | Rejected — `globalTeardown` runs once after all files complete, not between files; does not prevent stacking |
| Upgrade to nock 14, add `setupFilesAfterEnv` restore/activate | Reset nock in `setupFilesAfterEnv` per file | Rejected — tested and confirmed ineffective; the msw `apply()` call on the new instance stacks before the previous instance's `dispose()` runs |
| Upgrade to nock 14, use `maxWorkers: 1` | Serialize test files | Rejected — serialization alone does not prevent interceptor stacking; this was the first mitigation attempted and confirmed insufficient |
| Switch to MSW directly | Replace nock with MSW as the mocking library | Rejected — would require rewriting all five contract test files and their fixtures; nock 13 is stable and well-supported |
| Pin to nock 13 (chosen) | Downgrade to v13; identical API, no double-patching | Accepted — zero test changes, proven stable under Jest, no new dependencies |

---

## Consequences

**Positive:**
- All 15 test suites (78 tests) pass consistently in three consecutive full-suite runs.
- `maxWorkers: 1` is no longer needed — the test suite can run in parallel again
  (removed from `jest.config.js`).
- No additional Jest setup files are needed.

**Negative / Trade-offs:**
- nock 13 is in maintenance mode. Security patches are applied but no new features
  will be added. If a future Node.js version breaks the `https` monkey-patching
  mechanism used by nock 13, migration will be required.
- The nock 14 + Jest incompatibility is documented as a known issue in the nock
  repository. If a future nock 14.x release resolves it, the pin can be lifted.
  The decision to lift it should be tested by running the full suite three times
  consecutively under the candidate version before merging.
- `@types/nock` is pinned at `10.0.3`, which predates many nock 13 API additions.
  Type coverage for nock in tests is partial. This is a pre-existing condition and
  is not made worse by this decision.
