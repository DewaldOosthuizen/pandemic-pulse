# Tasks: Issue #117

## continent-stats.component.spec.ts
- [ ] Create `src/app/stats/components/continent-stats/continent-stats.component.spec.ts`
- [ ] Configure TestBed with ContinentStatsComponent declared, StatsService spy providing
      continentStats$ = of([]) and loading$ = of(false), NO_ERRORS_SCHEMA
- [ ] Write test: component creation (toBeTruthy)
- [ ] Write test: @Input() loading defaults to false
- [ ] Write test: continentResults getter returns empty array initially
- [ ] Write test: emitting a ContinentStats[] value from continentStats$ populates
      continentDataSource.data
- [ ] Write test: ngOnDestroy calls unsubscribe on all entries in _subscriptions

## global-stats.component.spec.ts
- [ ] Create `src/app/stats/components/global-stats/global-stats.component.spec.ts`
- [ ] Configure TestBed with GlobalStatsComponent declared, StatsService spy providing
      getAllCovidStats() = of(mockStats), convertHexToRgbOpacity returning a stub string,
      drawPieGraph returning null, GoogleAnalyticsService spy, NO_ERRORS_SCHEMA
- [ ] Write test: component creation (toBeTruthy)
- [ ] Write test: @Input() loading defaults to false
- [ ] Write test: getGlobalStats() sets _allResults (verified via allResults getter)
- [ ] Write test: logDonateToDev() calls gService.eventEmitter with category 'donate'
- [ ] Write test: ngOnDestroy unsubscribes all subscriptions

## quote.component.spec.ts
- [ ] Create `src/app/inspirational-quotes/components/quote.component.spec.ts`
- [ ] Configure TestBed with QuoteComponent declared, QuotesService spy providing
      quote$ = of(mockQuote), NO_ERRORS_SCHEMA
- [ ] Write test: component creation (toBeTruthy)
- [ ] Write test: selectedQuote initialises with loaded: false before ngOnInit
- [ ] Write test: subscription to quoteService.quote$ updates selectedQuote after detectChanges
- [ ] Write test: ngOnDestroy calls clearStore (spy on imported clearStore or verify store reset)

## privacy-consent-banner.component.spec.ts
- [ ] Create `src/app/common/components/privacy-consent-banner/privacy-consent-banner.component.spec.ts`
- [ ] Configure TestBed with PrivacyConsentBannerComponent declared, PrivacyConsentService spy
      providing consentGiven$ as BehaviorSubject<boolean>, AsyncPipe or NO_ERRORS_SCHEMA
- [ ] Write test: component creation (toBeTruthy)
- [ ] Write test: banner div is hidden (not present in DOM) when consentGiven$ emits true
- [ ] Write test: banner div is visible when consentGiven$ emits false
- [ ] Write test: accept() calls privacyConsent.grantConsent() exactly once

## export.component.spec.ts
- [ ] Create `src/app/common/components/data-export/components/export.component.spec.ts`
- [ ] Configure TestBed with ExportComponent declared, DocumentExportService spy
      (exportAsCSVFile, exportAsExcelFile), GoogleAnalyticsService spy (eventEmitter),
      NO_ERRORS_SCHEMA
- [ ] Write test: component creation (toBeTruthy)
- [ ] Write test: @Input() fileName defaults to empty string
- [ ] Write test: @Input() excludeColumn defaults to empty array
- [ ] Write test: @Input() source defaults to empty MatTableDataSource
- [ ] Write test: export() with exportOption='csv' calls documentExportService.exportAsCSVFile
- [ ] Write test: export() with exportOption='excel' calls documentExportService.exportAsExcelFile
- [ ] Write test: export() strips excluded columns from the data before passing to export service

## Validation
- [ ] Run `npx ng test --no-watch --no-progress --code-coverage --browsers=FirefoxHeadlessCustom`
      and confirm all five new specs pass with exit code 0
- [ ] Run `npm run lint` and confirm exit code 0 with no new violations
- [ ] Confirm code coverage for all five affected component files is above 0%
