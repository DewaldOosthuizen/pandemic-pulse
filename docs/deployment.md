# Monorepo development and deployment

## Local development

Install dependencies with `make install`, then run `make start` from the repository root.

- Frontend: `http://localhost:4203`
- Backend: `http://localhost:3203`

The start helper sets `APPSETTING_PORT=3203` and permits CORS only from the frontend origin. If port 4203 is already occupied, use `FRONTEND_PORT=4202 make start`; the helper keeps the backend CORS origin in sync. Backend configuration such as `APPSETTING_NEWS_API_KEY` can be placed in an ignored `backend/.env` file. Do not commit credentials.

## GitHub Actions

`.github/workflows/deploy.yml` runs frontend and backend checks on pull requests and pushes to `main`. Production deployment runs only for `main` (push or manual dispatch) after both checks pass. The workflow deploys each Vercel project from its corresponding subdirectory using a pinned Vercel CLI dependency.

Configure these repository secrets:

- `VERCEL_TOKEN` — a scoped Vercel deployment token
- `VERCEL_ORG_ID` — the Vercel team/account ID shared by the projects
- `VERCEL_FRONTEND_PROJECT_ID` — project ID for the Vercel project rooted at `frontend/`
- `VERCEL_BACKEND_PROJECT_ID` — project ID for the Vercel project rooted at `backend/`

Configure each Vercel project to use the stated subdirectory as its Root Directory. Since GitHub Actions is the production deployer, disable or restrict Vercel's automatic production Git deployments to avoid duplicate deployments.

The frontend production build reads `BACKEND_BASE_URL` and `GA_TRACKING_ID` from its Vercel production environment. Set the first to the deployed backend's public base URL and configure the GA tracking ID there as well. Configure the backend's production environment with the required upstream API key and, where browser requests are cross-origin, set `APPSETTING_ENABLE_CORS=true` and `APPSETTING_CORS_ORIGINS` to the exact frontend origin(s). Keep secrets in Vercel/GitHub settings, not in source files.

## Local CI

`make ci` runs linting, both test suites, and production builds. Frontend tests require Chrome/Chromium; install it locally and set `CHROME_BIN` if it is not on the default path. `make format-check` is an optional additional check; the current frontend sources have pre-existing formatting differences, so it is not part of the CI/deploy gate.

The pinned Vercel CLI is repository-level development tooling. Its current dependency audit reports 14 high and 12 moderate advisories (no critical advisories) after the scoped transitive overrides; re-audit this toolchain when updating the CLI rather than carrying overrides forward blindly.
