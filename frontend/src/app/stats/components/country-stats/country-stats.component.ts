import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, ChartType } from 'chart.js';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { IonGrid, IonRow, IonCol, IonItem, IonInput, IonButton, IonIcon, IonSpinner, IonCard, IonCardContent } from '@ionic/angular/standalone';
import { getLogger } from '../../../../config/loggerConfig';
import { CustomDatePipe2 } from 'src/app/common/pipes/customDate2.pipe.';
import { HistoricalStats } from '../../interface/historical-stats.interface';
import { HistoricalStatsRow } from '../../interface/historical-stats-row.interface';
import { Stats } from '../../interface/statsPayload';
import { StatsChartService } from '../../service/stats-chart.service';
import { StatsService } from '../../service/stats.service';
import { buildHistoricalStatsPresentation } from '../../utils/stats-chart-presenter.util';
import { ExportComponent } from '../../../common/components/data-export/components/export.component';
import { ChartSelectType1Component } from '../graphs-types/chart-select-type-1';

const log = getLogger('country-stats.components.ts');

export interface ListwiseEquatable<T> {
  equals(other: T): boolean;
}

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatPaginatorModule,
    MatSortModule,
    MatTableModule,
    IonGrid,
    IonRow,
    IonCol,
    IonItem,
    IonInput,
    IonButton,
    IonIcon,
    IonSpinner,
    IonCard,
    IonCardContent,
    ExportComponent,
    ChartSelectType1Component,
  ],
  selector: 'app-country-stats',
  templateUrl: './country-stats.component.html',
  styleUrls: ['./country-stats.component.scss'],
  animations: [
    trigger('detailExpand', [
      state('collapsed', style({ height: '0px', minHeight: '0' })),
      state('expanded', style({ height: '*' })),
      transition(
        'expanded <=> collapsed',
        animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)'),
      ),
    ]),
  ],
})
export class CountryStatsComponent implements OnInit, OnDestroy, AfterViewInit, ListwiseEquatable<Stats> {
  @Input() loading = false;
  public loadingHistorical = false;
  public expandedElement: Stats | null = null;
  public lastDays = 30;
  public historicalStatsChartType: ChartType = 'line';

  private results: Stats[] = [];
  private readonly dataSource = new MatTableDataSource<Stats>([]);
  private readonly countryHistoryDataSource = new MatTableDataSource<HistoricalStatsRow>([]);
  private readonly displayedColumns: string[] = [
    'country',
    'population',
    'cases',
    'active',
    'deaths',
    'recovered',
    'critical',
    'tests',
    'continent',
  ];
  private historicalData: HistoricalStats | null = { country: null };
  private historicalStatsChart: Chart | null = null;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChildren('historicalStatsCanvas') private historicalStatsCanvases!: QueryList<ElementRef<HTMLCanvasElement>>;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly statsService: StatsService,
    private readonly statsChartService: StatsChartService,
    private readonly cdRef: ChangeDetectorRef,
  ) {}

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  ngOnInit(): void {
    this.dataSource.filterPredicate = (data: Stats, filter: string) => {
      const lowerFilter = filter.trim().toLowerCase();
      return [data.country, data.countryInfo.iso2, data.countryInfo.iso3].some(
        (val) => val?.toLowerCase().includes(lowerFilter),
      );
    };

    this.getStatsForCountries();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private getStatsForCountries(): void {
    this.loading = true;
    this.statsService
      .getAllCovidStatsPerCountry()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.results = stats;
          this.dataSource.data = this.results;
          this.resetPagination();
          this.loading = false;
        },
        error: (error) => {
          log.error(
            () => `Failed to get stats for countries: ${error?.message ?? error}`,
            error,
          );
          this.loading = false;
        },
        complete: () => {
          this.loading = false;
        },
      });
  }

  private getAllHistoricalData(country: string, days: number): void {
    if (this.loadingHistorical) {
      return;
    }

    this.loadingHistorical = true;

    this.statsService
      .getCovidHistoricalStatsForCountry(country, days)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => this.handleHistoricalDataSuccess(data),
        error: (error) => this.handleHistoricalDataError(error, country),
        complete: () => (this.loadingHistorical = false),
      });
  }

  private handleHistoricalDataSuccess(data: HistoricalStats): void {
    this.historicalData = data;
    this.loadingHistorical = false;
    this.cdRef.detectChanges();
    queueMicrotask(() =>
      this.renderHistoricalStatsChart(this.historicalStatsChartType),
    );
  }

  private handleHistoricalDataError(error: unknown, country: string): void {
    log.error(
      () => `Failed to get historical stats for ${country}: ${error instanceof Error ? error.message : String(error)}`,
      error,
    );
    this.loadingHistorical = false;
  }

  public applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    this.resetPagination();
  }

  private resetPagination(): void {
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  public getExpandedElement(element: Stats | null): Stats | null {
    this.expandedElement = this.expandedElement === element ? null : element;

    if (this.expandedElement) {
      this.historicalData = { country: null };
      this.getAllHistoricalData(
        this.expandedElement.countryInfo.iso2,
        this.lastDays,
      );
    }

    return this.expandedElement;
  }

  public toggleHistoricalStatsView(chartType: ChartType): void {
    this.historicalStatsChartType = chartType;
    this.renderHistoricalStatsChart(chartType);
  }

  private renderHistoricalStatsChart(chartType: ChartType): void {
    if (!this.expandedElement) {
      return;
    }

    const canvas = this.resolveHistoricalCanvas(
      this.expandedElement.countryInfo.iso2,
    );
    const ctx = canvas?.nativeElement.getContext('2d') ?? null;

    const presentation = buildHistoricalStatsPresentation(
      this.historicalData,
      this.expandedElement,
      chartType,
      (hex, opacity) =>
        this.statsChartService.convertHexToRgbOpacity(hex, opacity),
      (value) => new CustomDatePipe2('en-ZA').transform(value) ?? '',
    );

    this.countryHistoryDataSource.data = presentation.rows;
    this.historicalStatsChart = this.statsChartService.drawLineBarRadarGraph(
      chartType,
      this.historicalStatsChart,
      canvas?.nativeElement ?? null,
      ctx,
      presentation.headings,
      presentation.datasets,
      presentation.title,
    );
  }

  private resolveHistoricalCanvas(
    iso2: string | undefined,
  ): ElementRef<HTMLCanvasElement> | undefined {
    return this.historicalStatsCanvases?.find(
      (canvasRef) => canvasRef.nativeElement.dataset['countryCode'] === iso2,
    );
  }

  public applyHistoricalLastDays(): void {
    if (this.expandedElement) {
      this.historicalData = { country: null };
      this.getAllHistoricalData(
        this.expandedElement.countryInfo.iso2,
        this.lastDays,
      );
    }
  }

  compareElement(element: Stats): boolean {
    return this.expandedElement === element;
  }

  equals(other: Stats): boolean {
    return this.expandedElement === other;
  }

  get getResults(): Stats[] {
    return this.results;
  }

  get getDataSource(): MatTableDataSource<Stats> {
    return this.dataSource;
  }

  get getCountryHistoryDataSource(): MatTableDataSource<HistoricalStatsRow> {
    return this.countryHistoryDataSource;
  }

  get getDisplayedColumns(): string[] {
    return [...this.displayedColumns];
  }

  get getHistoricalData(): HistoricalStats | null {
    return this.historicalData;
  }
}
