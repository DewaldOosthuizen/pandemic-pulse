# Pandemic Pulse

Pandemic Pulse brings the Ionic/Angular web app and its TypeScript/Express API into one repository.

## Repository layout

- `frontend/` — Ionic + Angular application
- `backend/` — Express API and upstream-data integrations
- `docs/` — monorepo setup and deployment documentation
- `.github/workflows/` — shared CI and production deployment pipeline

## Local development

Use Node.js 24 and npm 10 or 11. Install all project dependencies, then run both applications:

```sh
make install
make start
```

The frontend is served at <http://localhost:4203> and the backend at <http://localhost:3203>. `make start` enables CORS only for the local frontend origin. Backend secrets such as `APPSETTING_NEWS_API_KEY` belong in an untracked `backend/.env` file or the deployment platform's environment configuration; never commit them.

Useful commands:

```sh
make test       # frontend and backend tests
make lint       # frontend and backend lint
make build      # production builds for both applications
make ci         # lint, tests, and builds
```

See [docs/index.md](docs/index.md) for deployment setup and links to the application-specific documentation.
