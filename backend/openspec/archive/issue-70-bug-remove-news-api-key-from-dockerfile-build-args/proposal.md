# Proposal: Remove NEWS_API_KEY from Dockerfile Build ARGs

## Problem

The `Dockerfile` currently declares `APPSETTING_NEWS_API_KEY` as a build-time `ARG` and
exposes it in two separate image layers:

1. **Line 9** — `ARG APPSETTING_NEWS_API_KEY` declares the build argument.
2. **Line 17** — `RUN echo "APPSETTING_NEWS_API_KEY:" ${APPSETTING_NEWS_API_KEY}` prints
   the live secret value to stdout during the build, embedding it verbatim in the layer's
   run metadata.
3. **Line 50** — `RUN echo "APPSETTING_NEWS_API_KEY=${APPSETTING_NEWS_API_KEY}" >> .env`
   writes the **live, unmasked secret value** into a `.env` file on the filesystem of the
   `build-env` stage. This is the highest-severity exposure vector.
4. **Line 57** — `COPY --from=build-env /app /usr/src/app` copies the entire `/app`
   directory — including the `.env` file containing the live secret — verbatim into the
   final `run-env` stage. The secret is therefore present in the final image as a readable
   file AND in the intermediate layer history of both stages.

Any user who can pull the image from the registry can recover the live News API key by:
- Running `docker history --no-trunc <image>` to read layer commands.
- Extracting the image tarball and reading `.env` directly from the layer filesystem.

This violates Docker secrets best practices and OWASP A02:2021 Cryptographic Failures.
Any previously pushed image must be treated as compromised and the API key rotated immediately.

## Solution

Remove `APPSETTING_NEWS_API_KEY` from all build-time paths. The key must be injected at
**runtime** by the container platform (Azure App Service Application Settings), never baked
into any image layer.

No application code changes are required — `src/app/routes/news/newsRoutes.ts` already
reads `process.env.APPSETTING_NEWS_API_KEY` at request time, which works correctly when
the variable is supplied by the runtime environment.

---

## File: Dockerfile

### Before (lines 9, 17, 50 — insecure)

```dockerfile
# Line 9
ARG APPSETTING_NEWS_API_KEY

# Line 17 — prints live secret value into layer run metadata
RUN echo "APPSETTING_NEWS_API_KEY:" ${APPSETTING_NEWS_API_KEY}

# Line 50 — writes live secret value into .env file baked into the image layer;
# this file is then copied verbatim into the final run-env stage at line 57
RUN echo "APPSETTING_NEWS_API_KEY=${APPSETTING_NEWS_API_KEY}" >> .env
```

### After (remove all three occurrences)

```dockerfile
# Line 9 — DELETE entirely:
# ARG APPSETTING_NEWS_API_KEY   <-- removed

# Line 17 — DELETE entirely:
# RUN echo "APPSETTING_NEWS_API_KEY:" ${APPSETTING_NEWS_API_KEY}   <-- removed

# Line 50 — DELETE entirely:
# RUN echo "APPSETTING_NEWS_API_KEY=${APPSETTING_NEWS_API_KEY}" >> .env   <-- removed
```

The remaining `.env` entries (BASE_HREF, ENVIRONMENT, APPSETTING_PORT,
APPSETTING_ENABLE_CORS, APPSETTING_DEBUG) are non-sensitive and may remain.

---

## File: .github/workflows/master_covid19-hub-backend.yml

The current workflow does not pass `--build-arg APPSETTING_NEWS_API_KEY` — it uses
`actions/setup-node` + `npm ci` / `npm run build` directly and deploys via a publish
profile. No changes are required in the workflow file for this issue.

However, **after merging**, configure `APPSETTING_NEWS_API_KEY` as an Application Setting
in Azure App Service (portal or `az webapp config appsettings set`) so the runtime
container receives the key as an environment variable.

---

## File: src/app/routes/news/newsRoutes.ts

No changes required. The file already reads `process.env.APPSETTING_NEWS_API_KEY` at
request time. When the App Service injects the variable into the container environment,
`process.env` picks it up without any code modification.

---

## Security Note

The existing News API key has been present in image layers for every image built and
pushed since this Dockerfile was introduced. The key must be rotated at the News API
provider immediately after — or in parallel with — merging this fix.
