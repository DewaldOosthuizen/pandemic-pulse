# Architectural Decision Documents (ADD)

This directory records the significant architectural decisions made in the
covid19-hub-backend project. Each document captures the context that forced the
decision, the options that were considered, what was chosen, and the trade-offs
accepted.

| ADD | Title | Status |
|-----|-------|--------|
| [ADD-001](ADD-001-shared-http-client.md) | Shared typed HTTP client using Node built-in `https` | Accepted |
| [ADD-002](ADD-002-unified-response-envelope.md) | Unified API response envelope via ResourceHandler | Accepted |
| [ADD-003](ADD-003-input-validation-layer.md) | Centralised input validation with ValidationError | Accepted |
| [ADD-004](ADD-004-two-layer-rate-limiting.md) | Two-layer rate limiting — global and per-route | Accepted |
| [ADD-005](ADD-005-quote-cache-node-schedule.md) | In-memory quote cache with daily node-schedule refresh | Accepted |
| [ADD-006](ADD-006-safe-keys-debug-logging.md) | SAFE_KEYS allowlist for startup debug logging | Accepted |
| [ADD-007](ADD-007-nock-v13-pin.md) | Pin nock to v13 — reject nock v14 msw interceptor backend | Accepted |

## Conventions

- **Status values:** Proposed / Accepted / Deprecated / Superseded
- Superseded entries reference the ADD that replaces them.
- Keep prose concise; code snippets are illustrative, not normative.
- Do not delete superseded ADDs — update the status and add a reference.
