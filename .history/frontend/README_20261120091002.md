# Ionic

This project, Pandemic Pulse, is a front-end application developed using the Ionic framework with a primary focus on TypeScript, SCSS, and HTML.
It serves as the user interface for a COVID-19 information hub, providing a responsive and interactive platform for accessing pandemic-related data and insights.
The repository is designed to deliver a seamless user experience across multiple devices, leveraging modern web technologies and containerization support through Docker.

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 21.2.0.

## Build Toolchain

This project uses Angular's **Vite-based build system** via `@angular/build` (Angular 17+). The `angular.json` configures the following Vite-based builders:

| Builder | Purpose |
|---------|---------|
| `@angular/build:application` | Production/dev builds (Vite + esbuild) |
| `@angular/build:dev-server` | Development server (Vite-based) |
| `@angular/build:karma` | Unit test runner (Karma/Jasmine) |
| `@angular/build:extract-i18n` | i18n message extraction |

The legacy webpack-backed `@angular-devkit/build-angular` has been removed — only `@angular/build` remains for build operations.

### CommonJS Dependencies

Three packages in this project are CommonJS modules and require explicit allowlisting in `angular.json` under `projects.app.architect.build.options.allowedCommonJsDependencies`:

- `country-list` — used by news search component
- `file-saver` — used by document export service
- `xlsx-js-style` — used by document export service

These trigger build warnings ("Module 'X' is not ESM") during build. They are intentionally allowed to prevent optimization bailouts. Track for ESM-native alternatives — if replacements become available, the allowlist entries can be removed.

## Development server

Run `npm run start` for a dev server. Navigate to `http://localhost:4203/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

For CI-style execution with ChromeHeadless, use:

```bash
npm run test:ci
```

If Chrome is not on the default path, export `CHROME_BIN` first:

```bash
export CHROME_BIN=/usr/bin/google-chrome
npm run test:ci
```

In minimal local environments, `npm run test -- --watch=false --browsers=ChromeHeadless` will remain environment-blocked until a Chrome/Chromium binary is installed and `CHROME_BIN` points at it.

## Running end-to-end tests

End-to-end testing is not yet configured for this project. To add e2e support, install a runner
such as [Cypress](https://www.cypress.io/) or [Playwright](https://playwright.dev/) and follow
the Angular CLI integration guide at <https://angular.dev/tools/cli/end-to-end>.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## building for android

To build your Ionic Angular app for an Android phone, you need to follow these steps:

1. **Install Ionic CLI and Cordova/Capacitor**:   Make sure you have the Ionic CLI installed. If not, you can install it using npm. Also need to choose between Cordova and Capacitor for building the app. Capacitor is the recommended option for new projects.

   ```bash
   npm install -g @ionic/cli
   npm install @capacitor/core @capacitor/cli
   ```

2. **Add Android Platform**:   Navigate to your Ionic project directory and add the Android platform.

   ```bash
   ionic capacitor add android
   ```

3. **Build the Ionic App**:   Build your Ionic app. This will create the necessary web assets in the `www` folder.

   ```bash
   ionic build
   ```

4. **Copy Web Assets to Native Project**:   Copy the web assets to the native Android project.

   ```bash
   npx cap copy
   ```

5. **Open Android Studio**:   Open the Android project in Android Studio.

   ```bash
   npx cap open android
   ```

6. **Build and Run the App in Android Studio**:   In Android Studio, you can build and run the app on an Android emulator or a physical device. Make sure you have the Android SDK installed and configured.

   - Connect your Android device via USB or start an Android emulator.
   - Click on the "Run" button in Android Studio to build and deploy the app to your device.

  By following these steps, you should be able to build and deploy your Ionic Angular app to an Android phone.

## Docker

The `Dockerfile` accepts three build arguments:

| Argument     | Description                                      | Example value       |
|--------------|--------------------------------------------------|---------------------|
| `BASE_HREF`  | Base URL path for the Angular build (`--base-href`) | `/` or `/covid19/` |
| `ENVIRONMENT`| Angular build configuration to use              | `production` or `dev` |
| `PORT`       | Port the `serve` process listens on inside the container | `4203`         |

Example build command:

```bash
docker build \
  --build-arg BASE_HREF=/ \
  --build-arg ENVIRONMENT=production \
  --build-arg PORT=4203 \
  -t covid19-hub .
```

Run the container:

```bash
docker run -p 4203:4203 covid19-hub
```

## State Management

This application uses [@ngneat/elf](https://ngneat.github.io/elf/) for reactive state management.

Each feature module owns its own store, co-located within the feature directory following a
feature-slice pattern:

- `src/app/news/store/`
- `src/app/stats/store/`
- `src/app/virus/store/`
- `src/app/inspirational-quotes/store/`
- `src/app/activity-generator/store/`

There is no central `src/app/store/` directory — stores are distributed and owned by the feature
they serve. When adding a new feature, create a `store/` subdirectory inside the feature folder
and follow the existing store conventions.

ELF devtools are enabled in local and DEV environments (`developerTools: true`) and disabled in
production (`developerTools: false`).

## Configuration

### Deployment configuration (Azure + Vercel)

This project uses a build-time deployment preparation step instead of maintaining multiple duplicated
production environment files.

Before a production build, `npm run prepare:deploy` generates deployment-specific files under
`.generated/` for:

- `src/environments/environment.prod.ts`
- `src/index.html`
- `src/assets/robots.txt`
- `src/assets/sitemap.xml`

The generated files are then consumed by the Angular production build.

#### Environment variables

Use these environment variables to control the deployment-specific output:

| Variable | Purpose |
|----------|---------|
| `DEPLOY_TARGET` | Descriptive target label such as `AZURE` or `VERCEL` |
| `SITE_URL` | The actual host serving the frontend assets |
| `CANONICAL_URL` | The public URL search engines should index |
| `BACKEND_BASE_URL` | Backend/API base URL compiled into the Angular app |
| `ROBOTS_INDEX` | `true` to allow indexing, `false` to emit noindex/disallow behavior |
| `GA_TRACKING_ID` | Google Analytics tracking ID |

Important:

- `SITE_URL` and `CANONICAL_URL` are intentionally separate to support migration scenarios.
- Use the plain variable names above on both Vercel and Azure App Service.
- The prepare script also accepts `APPSETTING_<NAME>` as a fallback for Azure compatibility, but
  the plain names remain the primary cross-platform contract.

#### Build commands

| Command | Use case |
|---------|----------|
| `npm run build` | Standard production build (currently Azure-style/default flow, `--base-href ./`) |
| `npm run build:vercel` | Vercel production build (`--base-href /`) |

#### Vercel environment example

Configure these as Project Environment Variables in Vercel:

```bash
DEPLOY_TARGET=VERCEL
SITE_URL=https://pandemicpulse.ostaranova.com
CANONICAL_URL=https://pandemicpulse.ostaranova.com
BACKEND_BASE_URL=https://covid19-hub-backend.vercel.app
ROBOTS_INDEX=true
GA_TRACKING_ID=UA-XXXXXXXX-X
```

For Node/Angular build workflows on Azure App Service, these values are accessed through normal
`process.env.<NAME>` lookups. Do not rename the application contract to only use `APPSETTING_*`
variables.

#### Local verification example

Vercel-style verification:

```bash
DEPLOY_TARGET=VERCEL \
SITE_URL=https://covid19-hub-ionic.vercel.app \
CANONICAL_URL=https://pandemicpulse.ostaranova.com \
BACKEND_BASE_URL=https://covid19-hub-backend.vercel.app \
ROBOTS_INDEX=false \
npm run build:vercel
```

### Google Analytics (GA_TRACKING_ID)

The production and DEV environment files use a placeholder token `#{GA_TRACKING_ID}#` instead of a
real tracking ID. The actual Universal Analytics ID must be supplied at build time via a CI secret
variable — it must never be committed to source control.

#### GitHub Actions

1. Configure `GA_TRACKING_ID` in the frontend Vercel project's production environment.
2. The shared workflow at [`../.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) pulls those production settings before the frontend build.

#### Local development

The local environment file (`src/environments/environment.ts`) has `trackingId: ''`.
Analytics is intentionally disabled during local development — no secret is required.

#### Consequence of omitting the secret

If `GA_TRACKING_ID` is not set in CI, the placeholder `#{GA_TRACKING_ID}#` (or empty string) remains
in the built artifact. The guard in `app.component.ts` (`setupAnalytics()`) rejects placeholder and
empty values and disables analytics gracefully — no garbage sessions are sent to GA and a warning is
logged to the browser console.

### SonarQube

Repository-local SonarQube configuration lives in `sonar-project.properties`.

Run a local scan with:

```bash
npm run sonar
```

Expected prerequisites:

- `SONAR_HOST_URL` configured for your SonarQube instance
- `SONAR_TOKEN` configured with scan permission
- coverage generated under `coverage/app/lcov.info` via the Karma test run

### Developer Tools

`developerTools: true` is intentional for **local** (`environment.ts`) and **DEV** (`environment.dev.ts`)
environments — it enables verbose logging and debug surfaces during development.

`developerTools` is set to **`false`** in `environment.prod.ts` to prevent debug surfaces, verbose
logging, and ELF devtools from being exposed to end users of the production application.

### Debug Mode

The application includes a `debugMode()` function to control console output dynamically without reloading the page. This is useful for managing logging verbosity in production or during troubleshooting.

#### Usage

Control debug mode from the browser console:

```javascript
// Enable console output
window.debugMode(true);

// Disable console output
window.debugMode(false);

// Check current state (via localStorage)
localStorage.getItem('debug'); // returns 'true' or 'false'
```

#### Behavior

- **Enabled** (default): All console methods (`log`, `info`, `warn`, `error`, `debug`, `trace`, `assert`, `clear`) output normally.
- **Disabled**: All console methods are replaced with no-op functions, suppressing all console output.
- **Persistence**: The debug state is saved to `localStorage` and restored on page reload, so your preference persists across sessions.

#### Environment control

In `app.component.ts`, debug mode is controlled by the build environment:

```typescript
if (AppConfig.production) {
  window.debugMode(false);  // Disable for production
} else {
  window.debugMode(true);   // Enable for development
}
```

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for
the full workflow, including how to pick up an issue, branch naming conventions,
local validation steps, and the pull request process.
