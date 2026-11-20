# Proposal: Phase 5 — Remove Residual Analytics Plumbing

## Overview

Phase 4 removed all live `GoogleAnalyticsService` call sites, but the analytics abstraction and deployment-token plumbing still remain in the codebase as dead architecture. `src/app/common/providers/googleAnalytics.service.ts` and its spec are now isolated artifacts with no production consumers, while `src/environments/environment.ts`, `src/environments/environment.dev.ts`, `src/environments/environment.prod.ts`, and `scripts/prepare-deploy.js` still carry `googleAnalytics` / `GA_TRACKING_ID` configuration that no longer drives any runtime behavior. Leaving this shell in place is poor hygiene: it preserves a false integration story, keeps dead configuration in the build pipeline, and invites future maintainers to assume analytics is still active when it is not. This phase removes the obsolete service and token plumbing completely so the repository reflects the real runtime architecture.

## Issues

### Issue 1 — Dead GoogleAnalyticsService implementation and spec remain in the app

**File:** `src/app/common/providers/googleAnalytics.service.ts`

**Problem:** The service still exists under `providedIn: 'root'`, but the final footprint scan after phase 4 showed no production `GoogleAnalyticsService` or `eventEmitter` consumers anywhere under `src/app`; the only remaining references are the service file itself and `src/app/common/providers/googleAnalytics.service.spec.ts`. Keeping a root-provided service with no consumers is dead code and misrepresents the current architecture.

**Fix:** Delete `src/app/common/providers/googleAnalytics.service.ts` and `src/app/common/providers/googleAnalytics.service.spec.ts`. Before deletion, run a final repository-wide search to confirm no runtime imports remain outside the service/spec pair.

Before:
```typescript
@Injectable({ providedIn: 'root' })
export class GoogleAnalyticsService {
  public eventEmitter(...) {
    const gaFunction = (globalThis as typeof globalThis & { ga?: GoogleAnalyticsFunction }).ga;
    if (typeof gaFunction !== 'function') {
      return;
    }
    gaFunction('send', 'event', { ... });
  }
}
```

After:
```text
The obsolete analytics service and its spec are removed entirely.
No Angular provider remains for Google Analytics because the app no longer emits GA events.
```

### Issue 2 — Environment files still advertise a non-existent analytics integration

**File:** `src/environments/environment.ts`

**Problem:** The local environment still exposes a `googleAnalytics` object with `domain` and `trackingId` fields, even though no runtime code reads those values anymore. This is dead configuration and gives a false signal that analytics can be enabled by setting a tracking ID.

**Fix:** Remove the `googleAnalytics` block from `src/environments/environment.ts`, `src/environments/environment.dev.ts`, and `src/environments/environment.prod.ts`. Keep the remaining environment contract focused on fields that the app actually consumes.

Before:
```typescript
googleAnalytics: {
  domain: 'auto',
  trackingId: '',
},
```

After:
```typescript
export const AppConfig = {
  production: false,
  env: 'LOCAL',
  platform: 'LOCAL',
  developerTools: true,
  enableTracing: false,
  serviceBasePaths: {
    backend: 'http://localhost:8080',
  },
};
```

### Issue 3 — Deployment preparation script still substitutes an unused GA token

**File:** `scripts/prepare-deploy.js`

**Problem:** The deployment script still reads `GA_TRACKING_ID`, logs whether GA is configured, and injects `#{GA_TRACKING_ID}#` into generated files, even though phase 4 removed all live analytics consumers and `src/index.html` no longer injects analytics scripts. This is dead CI/runtime plumbing.

**Fix:** Remove `gaTrackingId` resolution, the GA-specific debug log, and the `#{GA_TRACKING_ID}#` replacement token from `scripts/prepare-deploy.js`. Ensure the generated environment/index replacements contain only values still used by the app.

Before:
```javascript
const gaTrackingId = getEnv('GA_TRACKING_ID', '');
logDebug(`GA tracking configured: ${gaTrackingId ? 'yes' : 'no'}`);
const replacements = {
  '#{GA_TRACKING_ID}#': gaTrackingId,
};
```

After:
```javascript
const replacements = {
  '#{DEPLOY_TARGET}#': deployTarget,
  '#{SITE_URL}#': siteUrl,
  '#{CANONICAL_URL}#': canonicalUrl,
  '#{BACKEND_BASE_URL}#': backendBaseUrl,
  '#{ROBOTS_META}#': robotsMetaContent,
  '#{ROBOTS_INDEXABLE}#': String(robotsIndex),
};
```

### Issue 4 — Build and repository metadata should no longer reference GA token wiring

**File:** `src/environments/environment.prod.ts`

**Problem:** The production environment still contains the placeholder comment `trackingId is substituted by CI pipeline before ng build (token: #{GA_TRACKING_ID}#)`, which is stale once the GA token plumbing is removed. Stale comments and placeholders are architectural debris and will confuse future deployment work.

**Fix:** Remove the stale comment and token placeholder as part of the environment cleanup. Then verify there are zero remaining `GA_TRACKING_ID`, `googleAnalytics`, `gaTrackingId`, and `GoogleAnalyticsService` references in the repository outside historical openspec archive entries.

Before:
```typescript
googleAnalytics: {
  domain: 'auto',
  // trackingId is substituted by CI pipeline before ng build (token: #{GA_TRACKING_ID}#)
  trackingId: '#{GA_TRACKING_ID}#',
},
```

After:
```text
No Google Analytics placeholder or token comment remains in active source/build files.
```
