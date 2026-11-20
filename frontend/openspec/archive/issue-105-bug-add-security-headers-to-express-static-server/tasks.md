# Tasks: Issue #105

## Dependencies

- [ ] Add `"helmet": "^8.0.0"` to the `dependencies` section of `package.json`
- [ ] Run `yarn add helmet` locally to update `yarn.lock`

## server.js — Helmet middleware (local / non-Docker path)

- [ ] Add `import helmet from 'helmet';` at the top of `server.js` after existing imports
- [ ] Insert `app.use(helmet({ ... }))` call before `app.use(express.static(...))` with the CSP directives: `defaultSrc: ["'self'"]`, `scriptSrc: ["'self'", "https://www.google-analytics.com"]`, `connectSrc: ["'self'", "https://disease.sh"]`, `imgSrc: ["'self'", "data:", "https:"]`, `styleSrc: ["'self'", "'unsafe-inline'"]`
- [ ] Enable HSTS in the helmet call: `hsts: { maxAge: 31536000, includeSubDomains: true }`
- [ ] Verify locally: `node server.js` then `curl -I http://localhost:8080` and confirm `Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security`, and `X-Content-Type-Options` headers are present in the response

## serve.json — Headers for Docker `serve`-based deployment

- [ ] Create `serve.json` at the repo root with a `headers` block covering `**` that sets `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`, and `Referrer-Policy` (values matching the Helmet config above)
- [ ] Confirm that `serve.json` values for CSP are consistent with the Helmet config in `server.js` (same allowed origins for `script-src` and `connect-src`)

## Dockerfile — Wire serve.json into the container entry point

- [ ] Update `CMD` on line 63 of `Dockerfile` from `CMD [ "serve", "-s", "dist", "-l", "${PORT}" ]` to `CMD [ "serve", "-s", "dist", "-l", "${PORT}", "--config", "serve.json" ]`
- [ ] Confirm that `COPY --from=build-env /app /usr/src/app` (line 44) already copies `serve.json` from the repo root — no additional `COPY` step needed
- [ ] Do NOT restore the commented-out `CMD ["node", "server.js"]` lines (56–57) unless a deliberate decision is made to switch the Docker entry point back to Express; that is out of scope for this issue

## Verification

- [ ] Docker build completes without error: `docker build --build-arg BASE_HREF=/ --build-arg ENVIRONMENT=production --build-arg PORT=8080 -t covid19-hub-ionic .`
- [ ] Container serves the app and headers are present: `docker run -p 8080:8080 covid19-hub-ionic` then `curl -I http://localhost:8080` — response must include `Content-Security-Policy`, `X-Frame-Options`, `Strict-Transport-Security`, `X-Content-Type-Options`
- [ ] No Angular assets (JS, CSS, fonts) are blocked by the new CSP — verify browser console is free of CSP violation errors after loading the app
- [ ] Google Analytics requests are not blocked (check Network tab — `https://www.google-analytics.com` requests succeed)
- [ ] disease.sh API calls are not blocked (check Network tab — `https://disease.sh` fetch requests succeed)
