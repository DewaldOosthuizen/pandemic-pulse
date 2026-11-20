# Proposal: Issue #105 — Add Security Headers to Express Static Server (Helmet, CSP, HSTS)

## Overview

The Angular SPA is currently deployed via two distinct paths: locally via `node server.js` and in Docker via the `serve` static file server (see Dockerfile line 60–63). Neither path emits HTTP security headers — no Content-Security-Policy, no X-Frame-Options, no Strict-Transport-Security, no X-Content-Type-Options. This exposes users to clickjacking, MIME-sniffing, and XSS via injected third-party content (disease.sh API payloads, Google Analytics). The fix has two parts: (1) harden `server.js` with Helmet for the local/non-Docker path, and (2) add a `serve.json` configuration to inject equivalent headers for the Docker `serve`-based path. The Dockerfile `CMD` currently uses `serve`, not `node server.js`; Issue #56–57 comment that out explicitly. Both deployment paths must be secured independently — a change to `server.js` alone is insufficient.

## Issues

### Issue 1

**File:** `server.js`
**Problem:** The Express static server (lines 1–17) has no security middleware. `app.use(express.static(...))` is the first and only middleware — no Helmet, no CSP, no HSTS, no X-Frame-Options. This path is used when running `node server.js` locally or in CI smoke-tests. As of lines 56–57 in the Dockerfile, `CMD ["node", "server.js"]` is commented out, so this file is NOT executed in the Docker container — but it remains the active server for local dev and any non-Docker deployment.
**Fix:** Install `helmet` as a production dependency and apply it before `express.static`. Configure CSP to allow `https://www.google-analytics.com` (analytics) and `https://disease.sh` (stats API). Enable HSTS with a one-year max-age and `includeSubDomains`. Before:

```js
// server.js (lines 7–10, current)
const app = express();

// Serve only the static files from the dist directory
app.use(express.static(path.join(__dirname, 'dist')));
```

After:

```js
import helmet from 'helmet';

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://www.google-analytics.com"],
      connectSrc: ["'self'", "https://disease.sh"],
      imgSrc: ["'self'", "data:", "https:"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true }
}));

// Serve only the static files from the dist directory
app.use(express.static(path.join(__dirname, 'dist')));
```

### Issue 2

**File:** `Dockerfile` (lines 56–63) + `serve.json` (new file)
**Problem:** The Docker run stage (lines 41–63) uses `serve -s dist -l ${PORT}` as the container entry point (line 63). The `CMD ["node", "server.js"]` line is commented out (lines 56–57). `serve` has no awareness of Helmet — it serves the `dist/` directory with no security headers. Any `helmet` changes to `server.js` have zero effect on the Docker-deployed container.
**Fix:** Add a `serve.json` configuration file at the repo root (or within `dist/` pre-copy) that instructs `serve` to attach the required HTTP security headers to every response. `serve` v14+ honours a `serve.json` file in the served directory. The `serve.json` must be copied into `dist/` during the Docker build, or placed at the repo root and passed to serve via `--config`. Relevant `serve.json` shape:

```json
{
  "headers": [
    {
      "source": "**",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self' https://www.google-analytics.com; connect-src 'self' https://disease.sh; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
      ]
    }
  ]
}
```

The Dockerfile `CMD` must be updated to reference this config:

```dockerfile
# Before (line 63):
CMD [ "serve", "-s", "dist", "-l", "${PORT}" ]

# After:
CMD [ "serve", "-s", "dist", "-l", "${PORT}", "--config", "serve.json" ]
```

And the `serve.json` must be copied into `/usr/src/app` (already covered since `COPY --from=build-env /app /usr/src/app` on line 44 copies the full repo tree, including any new `serve.json` at the root).

### Issue 3

**File:** `package.json`
**Problem:** `helmet` is not listed in `dependencies`. Without it the `npm install` / `yarn install` step in build-env will not install it, and `import helmet from 'helmet'` in `server.js` will fail at runtime.
**Fix:** Add `"helmet": "^8.0.0"` (or latest stable) to the `dependencies` section of `package.json`. Since the Docker build stage runs `yarn install` (Dockerfile line 30) against the full repo, adding it to `dependencies` ensures it is available in both Docker and local paths.
