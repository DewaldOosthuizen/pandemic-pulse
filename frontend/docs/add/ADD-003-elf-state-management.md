# ADD-003 — ELF (ngneat/elf) for Reactive State Management

| Field      | Value                              |
|------------|------------------------------------|
| Status     | Accepted                           |
| Date       | 2022-06-01                         |
| Author     | Dewald Oosthuizen                  |
| Relates to | ADD-001 (NgModule architecture)    |

---

## Context

The app fetches data from a backend API (stats, news, vaccine data) and must share
that data reactively across components without prop-drilling or repeated HTTP calls.
Two separate state domains exist: `stats` (continent-level COVID statistics) and
`news` (article search results with pagination, country, and keyword tracking).

The original implementation used direct `HttpClient` calls inside components with
local `BehaviorSubject` fields. As the component count grew this led to duplicate
HTTP calls and inconsistent loading states across the stats and news feature areas.

---

## Decision

Use `@ngneat/elf` as the reactive state library. ELF is a lightweight, RxJS-native
state management library. Each domain has:

- A **store** — ELF `createStore` with `withProps<State>`, encapsulated in a
  `*Store` injectable class that owns all mutation methods.
- A **query** — an injectable class that exposes typed `Observable<T>` streams
  derived from the store via ELF's `select` operator.
- A **service** — orchestrates HTTP calls, updates the store on success/error, and
  exposes the `void` or `Observable` interface to components.

```
StatsStore  ←──  StatsQuery  ←──  StatsService  ←──  Components
NewsStore   ←──  NewsQuery   ←──  NewsService   ←──  Components
```

ELF devtools integration (`devTools(store)`) is enabled for both stores to support
Redux DevTools inspection during development.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| NgRx | Full Redux pattern with actions, reducers, effects | Rejected — significant boilerplate overhead for a read-heavy app with two domains |
| Akita | Predecessor to ELF, same team | Rejected — ELF is the actively maintained successor |
| BehaviorSubject per service | Local reactive subjects in services | Rejected — no devtools, no structured query layer |
| ngneat/elf | Lightweight store + query pattern, RxJS-native | Accepted |

---

## Consequences

Positive:
- Single source of truth for stats and news data; no duplicate HTTP calls.
- `select` operator provides memoised, fine-grained observable streams.
- Redux DevTools integration available out of the box via `devTools()`.
- Minimal boilerplate compared to NgRx.

Negative / Trade-offs:
- A Store + Query + Service triple per domain is more files than a simple service
  with a BehaviorSubject, which may feel over-engineered for small domains.
- ELF has less community adoption than NgRx; future developers may need onboarding.
- `StatsService.init()` must be called explicitly by the first consuming component
  (lazy initialisation guard) — this is non-obvious and could cause stale state
  bugs if forgotten.
