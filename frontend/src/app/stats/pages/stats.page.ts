import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { SEOService } from '../../common/services/seo.service';
import { getLogger } from '../../../config/loggerConfig';
import { IonPage } from '../../common/interfaces/ionPage.interface';
import { StatsQuery } from '../query/stats.query';
import { StatsService } from '../service/stats.service';
import { QuoteComponent } from '../../inspirational-quotes/components/quote.component';
import { GlobalStatsComponent } from '../components/global-stats/global-stats.component';
import { ContinentStatsComponent } from '../components/continent-stats/continent-stats.component';
import { CountryStatsComponent } from '../components/country-stats/country-stats.component';

const log = getLogger('stats.page.ts');

@Component({
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    QuoteComponent,
    GlobalStatsComponent,
    ContinentStatsComponent,
    CountryStatsComponent,
  ],
  selector: 'app-stats',
  templateUrl: 'stats.page.html',
  styleUrls: ['stats.page.scss'],
})
export class StatsPage implements IonPage, OnInit, OnDestroy {
  loadingContinentStats = false;
  loadingCountryStats = false;

  constructor(
    private readonly seoService: SEOService,
    private readonly statsQuery: StatsQuery,
    private readonly statsService: StatsService,
    private readonly cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    log.info(() => 'stats page ngOnInit');
    this.statsService.init();
    this.loadCountryStats();
  }

  ngOnDestroy(): void {
    log.info(() => 'stats page ngOnDestroy');
    this.statsQuery.clearStore();
  }

  ionViewDidLoad() {
    log.info(() => 'stats page ionViewDidLoad');
  }

  ionViewWillEnter() {
    log.info(() => 'stats page ionViewWillEnter');
  }

  ionViewDidEnter() {
    log.info(() => 'stats page ionViewDidEnter');
    this.seoService.updateSEO(this.seoService.getStatsSEO());
  }

  ionViewWillLeave() {
    log.info(() => 'stats page ionViewWillLeave');
  }

  ionViewDidLeave(): void {
    log.info(() => 'stats page ionViewDidLeave');
    this.statsQuery.clearStore();
  }

  ionViewWillUnload(): void {
    log.info(() => 'stats page ionViewWillUnload');
  }

  get loading(): boolean {
    return this.loadingContinentStats || this.loadingCountryStats;
  }

  private loadCountryStats(): void {
    this.loadingCountryStats = true;
    this.cdRef.markForCheck();
    this.statsService
      .getAllCovidStatsPerCountry()
      .subscribe({
        next: () => {
          this.loadingCountryStats = false;
          this.cdRef.markForCheck();
        },
        error: (err) => {
          log.error(
            () => `Failed to load country stats: ${err instanceof Error ? err.message : String(err)}`,
            err instanceof Error ? err : undefined,
          );
          this.loadingCountryStats = false;
          this.cdRef.markForCheck();
        },
      });
  }
}
