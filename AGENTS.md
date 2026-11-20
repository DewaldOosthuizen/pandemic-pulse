# Pandemic Pulse

This repository combines the Ionic/Angular frontend and TypeScript/Express backend.

## Layout

- `frontend/` — Angular/Ionic client
- `backend/` — REST API
- `docs/` — repository-level development and deployment guidance
- `.github/workflows/deploy.yml` — pull-request CI and production deployment to Vercel

## Workflow

- Use Node.js 24 and npm 10 or 11.
- Run `make start` to start both development servers; use `make ci` for local CI checks.
- Keep frontend and backend dependency installs isolated in their respective directories. The root package is only for repository-level tooling.
- Keep secrets out of source control. `.env` files and Vercel link metadata are ignored.
- Production deploys run only for `main` and require both application checks to pass.
- Read [docs/index.md](docs/index.md) for deployment prerequisites and application documentation links.
