## Overview

The `Dockerfile` runtime stage (`run-env`) currently bases on `node:24-bullseye-slim` (Debian 11),
whose LTS support ended in June 2026. Once EOL, the upstream image stops receiving OS-level security
patches (openssl, glibc, etc.), causing vulnerability scanners (Trivy, Snyk, Dependabot) to flag
unresolvable CVEs and potentially blocking the Azure deployment pipeline. The fix is a single-line
change — replace `node:24-bullseye-slim` with `node:24-bookworm-slim` (Debian 12) in the runtime
stage. No application code or build stage changes are required.

## Issues

### Issue 1
**File:** `Dockerfile`
**Problem:** Line 52 declares `FROM node:24-bullseye-slim AS run-env`. Debian 11 (Bullseye) reached
end-of-life in June 2026 and will no longer receive security patches, leaving system packages
(openssl, glibc, curl, etc.) in the final production image perpetually unpatched.
**Fix:** Replace the base image on line 52 with `node:24-bookworm-slim` (Debian 12 LTS, actively
maintained). Before/after:

```dockerfile
# Before (line 52)
FROM node:24-bullseye-slim AS run-env

# After (line 52)
FROM node:24-bookworm-slim AS run-env
```
