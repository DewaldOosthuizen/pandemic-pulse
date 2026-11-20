import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { Chart, ChartType } from 'chart.js';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { IonSpinner } from '@ionic/angular/standalone';

import { getLogger } from '../../../../config/loggerConfig';
import { ContinentStats } from '../../interface/continentStatsPayload';
import { StatsChartService } from '../../service/stats-chart.service';
import { StatsService } from '../../service/stats.service';
import { buildContinentStatsPresentation } from '../../utils/stats-chart-presenter.util';
import { ChartSelectType1Component } from '../graphs-types/chart-select-type-1';

const log = getLogger('continent-graph.components.ts');

@Component({
  standalone: true,
  imports: [CommonModule, IonSpinner, ChartSelectType1Component],
  selector: 'app-continent-graphs',
  templateUrl: './continent-graphs.component.html',
  styleUrls: ['./continent-graphs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContinentGraphsComponent implements OnDestroy, AfterViewInit {
  @Input() loading = false;
  public continentStatsChartType: ChartType = 'bar';

  private _continentResults: ContinentStats[] | null = [];
  private _continentStatsChart: Chart | null = null;
  private readonly _subscriptions: Subscription[] = [];

  @ViewChild('continentStatsCanvas')
  private continentStatsCanvas?: ElementRef<HTMLCanvasElement>;

  constructor(
    private readonly statsService: StatsService,
    private readonly statsChartService: StatsChartService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngAfterViewInit(): void {
    this.getStatsForContinents();
  }

  ngOnDestroy(): void {
    this._subscriptions.forEach((sub) => sub.unsubscribe());
  }

  getStatsForContinents(): void {
    this._subscriptions.push(
      this.statsService.continentStats$.subscribe({
        next: (value) => {
          if (value && value.length > 0) {
            this._continentResults = value;
            setTimeout(() => {
              this.renderContinentChart();
              this.cdr.markForCheck();
            }, 0);
          }
        },
        error: (error) => {
          log.error(() => 'Failed to get stats for continents: ', error);
          this.loading = false;
        },
      }),
    );

    this._subscriptions.push(
      this.statsService.loading$.subscribe({
        next: (loading) => {
          this.loading = loading;
        },
      }),
    );
  }

  toggleContinentStatsView(value: ChartType): void {
    this.continentStatsChartType = value;
    this.renderContinentChart();
  }

  private renderContinentChart(): void {
    const canvas = this.continentStatsCanvas?.nativeElement ?? null;
    const ctx = canvas?.getContext('2d') ?? null;
    const presentation = buildContinentStatsPresentation(
      this._continentResults,
      this.continentStatsChartType,
      (hex, opacity) =>
        this.statsChartService.convertHexToRgbOpacity(hex, opacity),
    );

    this._continentStatsChart = this.statsChartService.drawLineBarRadarGraph(
      this.continentStatsChartType,
      this._continentStatsChart,
      canvas,
      ctx,
      presentation.headings,
      presentation.datasets,
      presentation.title,
    );

    this.cdr.markForCheck();
  }
}
