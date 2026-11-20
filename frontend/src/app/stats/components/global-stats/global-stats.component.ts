import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartType } from 'chart.js';
import { Subscription } from 'rxjs';
import { IonGrid, IonRow, IonCol, IonSpinner, IonIcon, IonCard, IonCardContent } from '@ionic/angular/standalone';

import { getLogger } from '../../../../config/loggerConfig';
import { Stats } from '../../interface/statsPayload';
import { StatsChartService } from '../../service/stats-chart.service';
import { StatsService } from '../../service/stats.service';
import { buildGlobalStatsPresentation } from '../../utils/stats-chart-presenter.util';
import { CustomDateTimePipe } from '../../../common/pipes/customDateTime.pipe';
import { ChartSelectType2Component } from '../graphs-types/chart-select-type-2';
import { StatDetailCardComponent } from '../stat-detail-card/stat-detail-card.component';

const log = getLogger('global-stats.components.ts');

@Component({
  standalone: true,
  imports: [
    CommonModule,
    IonGrid,
    IonRow,
    IonCol,
    IonSpinner,
    IonIcon,
    IonCard,
    IonCardContent,
    CustomDateTimePipe,
    ChartSelectType2Component,
    StatDetailCardComponent,
  ],
  selector: 'app-global-stats',
  templateUrl: './global-stats.component.html',
  styleUrls: ['./global-stats.component.scss'],
})
export class GlobalStatsComponent implements OnInit, OnDestroy, AfterViewInit {
  loading = false;
  public globalStatsChartType: ChartType = 'doughnut';

  private _allResults: Stats | null = null;
  private _globalStatsChart: Chart | null = null;
  private readonly _subscriptions: Subscription[] = [];

  @ViewChild('globalStatsCanvas')
  private globalStatsCanvas?: ElementRef<HTMLCanvasElement>;

  constructor(
    private readonly statsService: StatsService,
    private readonly statsChartService: StatsChartService,
    private readonly cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.getGlobalStats();
  }

  ngAfterViewInit(): void {
    if (this._allResults) {
      this.renderGlobalChart();
    }
  }

  ngOnDestroy(): void {
    this._subscriptions.forEach((sub) => sub.unsubscribe());
  }

  getGlobalStats(): void {
    this.loading = true;
    const covidStatsSubscription = this.statsService
      .getAllCovidStats()
      .subscribe({
        next: (value) => {
          this._allResults = value;
          this.loading = false;
          this.cdRef.detectChanges();
          queueMicrotask(() => this.renderGlobalChart());
        },
        error: (error) => {
          log.error(
            () => `Failed to get global stats: ${error?.message ?? error}`,
            error,
          );
          this.loading = false;
          this.cdRef.detectChanges();
        },
      });
    this._subscriptions.push(covidStatsSubscription);
  }

  toggleGlobalStatsView(value: ChartType): void {
    this.globalStatsChartType = value;
    this.renderGlobalChart();
  }

  private renderGlobalChart(): void {
    const canvas = this.globalStatsCanvas?.nativeElement ?? null;
    const ctx = canvas?.getContext('2d') ?? null;
    const presentation = buildGlobalStatsPresentation(
      this._allResults,
      (hex, opacity) =>
        this.statsChartService.convertHexToRgbOpacity(hex, opacity),
    );

    this._globalStatsChart = this.statsChartService.drawPieGraph(
      this.globalStatsChartType,
      this._globalStatsChart,
      canvas,
      ctx,
      presentation.headings,
      presentation.data,
      presentation.colors,
      presentation.title,
    );
  }

  get allResults(): Stats | null {
    return this._allResults;
  }
}
