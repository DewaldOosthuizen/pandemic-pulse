# ADD-007 — ChromeHeadless Replaces Firefox in CI Test Runner

| Field      | Value                                    |
|------------|------------------------------------------|
| Status     | Accepted                                 |
| Date       | 2026-06-02                               |
| Author     | Dewald Oosthuizen                        |
| Relates to | ADD-006 (AJV version scoping / CI fixes) |

---

## Context

The Node.js CI workflow ran Karma unit tests using `FirefoxHeadlessCustom` and
installed Firefox via `sudo apt-get install -y firefox` as a workflow step.

GitHub Actions Ubuntu runners (ubuntu-latest as of 2024) ship Firefox as a
**snap package** rather than a native `.deb` binary. Snap-confined applications
run in a restricted sandbox that prevents Karma's `karma-firefox-launcher` from
spawning Firefox as a subprocess. The result was Karma timing out with:

```
WARN [launcher]: Firefox was not killed in 2000 ms, sending SIGKILL.
[launcher]: Firefox Headless has not captured in 60000 ms, killing.
```

This caused every CI test run to fail on the test step regardless of test correctness.

---

## Decision

Remove the `apt-get install firefox` CI step entirely. Switch the Karma browser to
`ChromeHeadless` in the CI `ng test` command:

```yaml
- name: Run unit tests with coverage
  run: npx ng test --no-watch --no-progress --code-coverage --browsers=ChromeHeadless
```

Chrome is pre-installed on all GitHub Actions Ubuntu runners as a native binary
(via the `google-chrome-stable` package) and is compatible with `karma-chrome-launcher`.

`karma.conf.js` retains the `FirefoxHeadlessCustom` launcher configuration so
developers who prefer Firefox can still run tests locally with
`ng test --browsers=FirefoxHeadless`.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Fix Firefox snap issue | Use `snap run firefox` or `--no-sandbox` flags | Rejected — fragile; snap confinement is a moving target |
| Pin ubuntu-20.04 runner | Uses apt Firefox, not snap | Rejected — Ubuntu 20.04 runner is deprecated |
| Switch to ChromeHeadless | Chrome pre-installed as native binary | Accepted |
| Containerise tests | Docker image with controlled browser | Rejected — adds significant CI complexity |

---

## Consequences

Positive:
- Test step runs reliably on current and future `ubuntu-latest` runners.
- No browser installation step needed; CI startup time is reduced by ~30 seconds.
- Chrome Headless runs faster than Firefox in headless mode.

Negative / Trade-offs:
- CI browser is now Chrome-only; Firefox-specific rendering differences will not
  be caught in CI. Acceptable for a unit test suite (not a cross-browser E2E suite).
- Local developer experience defaults to Chrome if running the CI-identical command;
  Firefox support remains available but must be specified explicitly.
