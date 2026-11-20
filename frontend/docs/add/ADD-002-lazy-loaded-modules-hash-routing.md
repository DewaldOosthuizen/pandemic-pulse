# ADD-002 — Lazy-Loaded Feature Modules with Hash-Based Routing

| Field      | Value                          |
|------------|--------------------------------|
| Status     | Accepted                       |
| Date       | 2021-01-01                     |
| Author     | Dewald Oosthuizen              |
| Relates to | ADD-001 (NgModule architecture) |

---

## Context

The application is a multi-section Ionic SPA covering: global stats, per-country
stats, virus information (about, prevention, vaccines), news, settings, donation,
and activity generator. Loading all modules eagerly at startup would increase the
initial bundle size and time-to-interactive on mobile — the primary target platform.

Additionally, the app is deployed as a static site (Azure Static Web Apps). Static
hosts do not natively support HTML5 history-mode routing (`pushState`) without
custom rewrite rules. Hash-based routing (`useHash: true`) guarantees that direct
links and page refreshes resolve to `index.html` without server configuration.

---

## Decision

All feature areas are registered as lazily loaded routes in `app-routing.module.ts`
using the `loadChildren` + dynamic `import()` pattern. The Angular router is
configured with `PreloadAllModules` as the preloading strategy (silently preloads
idle modules after bootstrap) and `useHash: true` for static host compatibility.

```typescript
{ path: 'the-virus', loadChildren: () =>
    import('./virus/tabs/virus-tabs.module').then(m => m.VirusTabsPageModule) }
```

A wildcard route `**` redirects to `/tabs/stats` so unknown paths land on the
default view rather than a blank screen.

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Eager loading | Import all modules in AppModule | Rejected — large initial bundle |
| Lazy loading + HTML5 routing | loadChildren + pushState | Rejected — requires server rewrite rules not available on all static hosts |
| Lazy loading + hash routing | loadChildren + useHash:true | Accepted |

---

## Consequences

Positive:
- Initial bundle contains only core shell; each feature module is fetched on
  first navigation.
- `PreloadAllModules` minimises perceived latency after initial load.
- Works on any static host (GitHub Pages, Azure Static Web Apps, Netlify) without
  rewrite configuration.

Negative / Trade-offs:
- Hash URLs (`/#/tabs/stats`) are less readable than path URLs.
- Hash routing makes server-side rendering (SSR / Angular Universal) non-trivial
  if ever pursued.
- Two routing module files exist (`app-routing.module.ts` and
  `app.routing.module.ts`) — the latter is the active one used in `AppModule`.
  The former is a duplicate and should be removed in a cleanup pass.
