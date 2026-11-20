## Overview

Five Angular components — ContinentStatsComponent, GlobalStatsComponent, QuoteComponent,
PrivacyConsentBannerComponent, and ExportComponent — have no corresponding *.spec.ts files.
The CI workflow runs ng test with code coverage on every push and PR, but these components
contribute zero coverage, meaning any rendering regression, broken subscription, or broken
export logic will escape automated detection. The fix is to create one spec file per component,
following the established pattern in country-stats.component.spec.ts: jasmine.createSpyObj for
all service dependencies, NO_ERRORS_SCHEMA to suppress child-component noise, and TestBed
declarations/providers. Each spec covers component creation, @Input() defaults, observable
subscription behaviour, key conditional branches, user interactions, and ngOnDestroy cleanup.

## Issues

### Issue 1
**File:** `src/app/stats/components/continent-stats/continent-stats.component.spec.ts` (new file)
**Problem:** ContinentStatsComponent has no spec. It subscribes to statsService.continentStats$
and statsService.loading$, populates a MatTableDataSource, and exposes continentResults and
continentDataSource getters. None of this is verified by any automated test.
**Fix:** Create the spec. Mock StatsService with continentStats$ = of([]) and loading$ = of(false).
Assert component creation, @Input() loading defaults to false, continentResults returns empty
array initially, and that emitting a value from continentStats$ populates continentDataSource.data.
Verify ngOnDestroy unsubscribes all entries in _subscriptions.

### Issue 2
**File:** `src/app/stats/components/global-stats/global-stats.component.spec.ts` (new file)
**Problem:** GlobalStatsComponent has no spec. It calls statsService.getAllCovidStats() on init,
drives a Chart.js canvas via DOM manipulation in toggleGlobalStatsView(), and tracks donate
clicks via GoogleAnalyticsService. None of this is verified.
**Fix:** Create the spec. Mock StatsService.getAllCovidStats() returning of(mockStats) and stub
convertHexToRgbOpacity / drawPieGraph. Mock GoogleAnalyticsService.eventEmitter. Assert:
component creation, @Input() loading defaults false, getGlobalStats() sets _allResults (via
allResults getter), logDonateToDev() calls gService.eventEmitter with 'donate'.
toggleGlobalStatsView DOM manipulation should be tested with a minimal fixture element or
stubbed via spyOn(document, 'getElementById').

### Issue 3
**File:** `src/app/inspirational-quotes/components/quote.component.spec.ts` (new file)
**Problem:** QuoteComponent has no spec. It uses ChangeDetectionStrategy.OnPush, subscribes to
quoteService.quote$ in ngOnInit calling cdr.markForCheck() on each emission, and calls the
module-level clearStore() function on destroy. None of this is tested.
**Fix:** Create the spec. Mock QuotesService with quote$ = of(mockQuote). Assert: component
creation, selectedQuote initialises with loaded: false, subscribing to quote$ updates
selectedQuote, and ngOnDestroy calls clearStore (spy on the imported clearStore function or
verify side-effects through the quotesStore).

### Issue 4
**File:** `src/app/common/components/privacy-consent-banner/privacy-consent-banner.component.spec.ts` (new file)
**Problem:** PrivacyConsentBannerComponent has no spec. Its entire visibility is driven by
PrivacyConsentService.consentGiven$ via async pipe and the accept() method delegates to
privacyConsent.grantConsent(). Neither path is tested.
**Fix:** Create the spec. Mock PrivacyConsentService with consentGiven$ as a BehaviorSubject.
Assert: component creation, the banner div is absent from the DOM when consentGiven$ emits true,
the banner div is present when consentGiven$ emits false, and accept() calls
privacyConsent.grantConsent() exactly once.

### Issue 5
**File:** `src/app/common/components/data-export/components/export.component.spec.ts` (new file)
**Problem:** ExportComponent has no spec. export() reads filteredData or falls back to data,
strips excluded columns, then dispatches to exportAsCSV() or exportAsXLSX() based on exportOption.
DocumentExportService and GoogleAnalyticsService calls are unverified.
**Fix:** Create the spec. Mock DocumentExportService (exportAsCSVFile, exportAsExcelFile) and
GoogleAnalyticsService (eventEmitter). Assert: component creation, @Input() defaults (fileName='',
excludeColumn=[], source=empty MatTableDataSource), export() with exportOption='csv' calls
documentExportService.exportAsCSVFile, export() with exportOption='excel' calls
documentExportService.exportAsExcelFile, excluded columns are stripped from the data passed to the
export service.
