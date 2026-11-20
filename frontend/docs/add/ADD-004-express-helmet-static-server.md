# ADD-004 — Express Static Server with Helmet Security Headers

| Field      | Value                    |
|------------|--------------------------|
| Status     | Accepted                 |
| Date       | 2023-09-01               |
| Author     | Dewald Oosthuizen        |
| Relates to | ADD-002 (hash routing)   |

---

## Context

The Angular/Ionic app is compiled to a static `dist/` folder by `ng build`. In
production it is served by a minimal Express.js server (`server.js`) rather than a
bare CDN or `http-server`, primarily because:

1. The Heroku/Azure deployment target expects a `npm start` command that launches a
   process binding a port.
2. A custom Node.js server allows security headers to be injected without relying on
   CDN/host configuration, which varies by deployment platform.

The initial `server.js` had no security headers and no HTTP Strict Transport
Security. A separate issue (issue-105, issue-118) surfaced this gap. Helmet was
chosen to apply a standard baseline.

---

## Decision

`server.js` uses Express + Helmet to serve the static `dist/` directory:

- `helmet()` is applied with an explicit `contentSecurityPolicy` directive set:
  - `scriptSrc` allows `self` and `https://www.google-analytics.com`
  - `connectSrc` allows `self` and `https://disease.sh` (the stats API)
  - `styleSrc` includes `'unsafe-inline'` (required by Ionic's ViewEncapsulation;
    documented for future hardening via nonces/hashes)
- `hsts` is enabled with `maxAge: 31536000` and `includeSubDomains: true`.
- All non-matching paths serve `index.html` to support the SPA's hash routing.
- Port is configurable via `APPSETTING_PORT` environment variable (Heroku / Azure
  App Service convention), defaulting to `8080`.

```javascript
app.use(helmet({ contentSecurityPolicy: { ... }, hsts: { ... } }));
app.use(express.static(path.join(__dirname, 'dist')));
app.get('/*', (_req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));
```

---

## Options Considered

| Option | Description | Verdict |
|--------|-------------|---------|
| Bare `http-server` npm package | Serves dist with no headers | Rejected — no CSP or HSTS support |
| CDN-level headers (Azure config) | Define headers in host platform | Rejected — couples security config to deployment platform; not portable |
| Express + Helmet | Portable Node.js server with security middleware | Accepted |
| Nginx | High-performance static server | Rejected — requires Docker or server provisioning; overkill for this scale |

---

## Consequences

Positive:
- Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, etc.) are
  applied uniformly regardless of hosting platform.
- The server is portable: the same `npm start` works locally, on Heroku, and on
  Azure App Service.
- Headers are version-controlled alongside the application code.

Negative / Trade-offs:
- `'unsafe-inline'` in `styleSrc` weakens the CSP. Ionic's runtime style injection
  makes nonce/hash-based style CSP impractical without deeper framework changes.
  This is a known and accepted limitation, documented in an inline comment.
- Express adds a runtime Node.js process; a pure static CDN deployment would have
  lower latency and no cold-start cost.
