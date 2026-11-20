# Tasks: Phase 5 — Remove Residual Analytics Plumbing

## Service and Spec Removal

- [ ] Run a repository-wide search for `GoogleAnalyticsService` and `eventEmitter` in active source to confirm there are no remaining runtime consumers outside the service/spec pair.
- [ ] Delete `src/app/common/providers/googleAnalytics.service.ts`.
- [ ] Delete `src/app/common/providers/googleAnalytics.service.spec.ts`.

## Environment Cleanup

- [ ] Remove the `googleAnalytics` block from `src/environments/environment.ts`.
- [ ] Remove the `googleAnalytics` block from `src/environments/environment.dev.ts`.
- [ ] Remove the `googleAnalytics` block from `src/environments/environment.prod.ts`.
- [ ] Remove stale comments that mention `GA_TRACKING_ID` token substitution.

## Deploy Script Cleanup

- [ ] In `scripts/prepare-deploy.js`, remove `gaTrackingId` environment resolution.
- [ ] Remove the `GA tracking configured` debug log from `scripts/prepare-deploy.js`.
- [ ] Remove `#{GA_TRACKING_ID}#` from the replacements map in `scripts/prepare-deploy.js`.
- [ ] Verify `prepare-deploy.js` still generates `.generated/src/environments/environment.prod.ts` and `.generated/src/index.html` correctly after the cleanup.

## Verification

- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.
- [ ] Run `npm run test -- --watch=false --browsers=ChromeHeadless` and document the known Chrome-binary blocker if it remains unchanged.
- [ ] Search the active codebase for `GA_TRACKING_ID`, `googleAnalytics`, `gaTrackingId`, `GoogleAnalyticsService`, and `eventEmitter` and confirm zero matches outside `openspec/archive/`.
