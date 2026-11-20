## Overview

No `.dockerignore` file exists in the repository. The `Dockerfile` (line 19, `build-env` stage) executes `COPY . /app` before any exclusion is applied, meaning `node_modules/`, `dist/`, `.env`, `.git/`, and local analysis artefacts (`graphify-out/`, `.codegraph/`, `.understand-anything/`) are all copied into the Docker build context. Even though the `build-env` stage later deletes `.env` and rewrites it with sanitised build-time ARGs, the original `.env` file is still recoverable from the intermediate image layer via `docker history`. The fix is to add a `.dockerignore` at the repository root, which instructs the Docker daemon to exclude the listed paths before the build context is ever sent to the daemon — making secret exposure via layer history impossible and reducing build context size significantly.

## Issues

### Issue 1

**File:** `.dockerignore` (new file)
**Problem:** No `.dockerignore` exists, so `COPY . /app` in the `build-env` stage sends every file — including `node_modules/`, `.env`, `.git/`, and large local tooling artefacts — into the Docker build context. An `.env` file present on the CI/CD agent is silently baked into the intermediate layer and is recoverable via `docker history <image>`, exposing secrets such as `APPSETTING_NEWS_API_KEY`.
**Fix:** Create `.dockerignore` at the repository root containing the following entries:

Before (no file):
```
(file does not exist)
```

After (`.dockerignore`):
```
node_modules/
dist/
coverage/
.git/
.env
*.env
.history/
graphify-out/
.codegraph/
.understand-anything/
```

### Issue 2

**File:** `Dockerfile`
**Problem:** The `build-env` stage declares `ARG APPSETTING_NEWS_API_KEY` is absent, but secrets could still be present in a `.env` file on the agent. More critically, the `COPY . /app` on line 19 runs before any layer-level secret removal. The `rm -rf .env` on line 36 removes the file from the filesystem but the original `.env` is already committed to the layer created by the `COPY` instruction and is recoverable via `docker history`.
**Fix:** With `.dockerignore` in place, `.env` is excluded before the build context reaches the daemon, so the `rm -rf .env` on line 36 becomes a safety net rather than the primary defence. No structural change to `Dockerfile` is required for the fix — the `.dockerignore` is the authoritative exclusion mechanism. Document via a comment on line 19 that `.dockerignore` governs what is included.

Before (Dockerfile line 19):
```dockerfile
# Copy application source code to /app
COPY . /app
```

After (Dockerfile line 19):
```dockerfile
# Copy application source code to /app
# Exclusions are governed by .dockerignore at the repository root.
COPY . /app
```
