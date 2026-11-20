import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, AfterViewInit, Input, ViewChild } from '@angular/core';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { IonSpinner, IonIcon } from '@ionic/angular/standalone';
import { ContinentGraphsComponent } from '../continent-graphs/continent-graphs.component';
import { StatsService } from '../../service/stats.service';
import { ContinentStats } from '../../interface/continentStatsPayload';
import { Subscription } from 'rxjs';
import { getLogger } from '../../../../config/loggerConfig';

const log = getLogger('continent-stats.components.ts');

@Component({
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatSortModule,
    IonSpinner,
    IonIcon,
    ContinentGraphsComponent,
  ],
  selector: 'app-continent-stats',
  templateUrl: './continent-stats.component.html',
  styleUrls: ['./continent-stats.component.scss'],
})
export class ContinentStatsComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input() loading = false;

  private _continentResults: Array<ContinentStats> | null = null;
  private readonly _continentDataSource = new MatTableDataSource<ContinentStats>([]);

  continentColumns: string[] = [
    'continent',
    'population',
    'cases',
    'active',
    'deaths',
    'recovered',
    'critical',
  ];

  private readonly _subscriptions: Subscription[] = [];

  @ViewChild(MatSort, { static: true }) sort: MatSort = new MatSort();

  constructor(private readonly statsService: StatsService) {
    this._continentDataSource = new MatTableDataSource<ContinentStats>([]);
    this._continentResults = [];
  }

  ngAfterViewInit(): void {
    this._continentDataSource.sort = this.sort;
  }

  ngOnInit(): void {
    this.statsService.init();
    this.getStatsForContinents();
  }

  ngOnDestroy(): void {
    this._subscriptions.forEach((sub) => sub.unsubscribe());
  }

  getStatsForContinents(): void {
    const continentStatsSubscription =
      this.statsService.continentStats$.subscribe({
        next: (value) => {
          if (value && value.length > 0) {
            this._continentResults = value;
            if (this._continentResults != null) {
              this._continentDataSource.data = this._continentResults;
            }
          }
        },
        error: (error) => {
          log.error(() => 'Failed to get stats for continents: ', error);
          this.loading = false;
        },
      });

    const loadingSubscription = this.statsService.loading$.subscribe({
      next: (loading) => {
        this.loading = loading;
      },
    });

    this._subscriptions.push(continentStatsSubscription, loadingSubscription);
  }

  get continentResults(): Array<ContinentStats> {
    return this._continentResults != null ? [...this._continentResults] : [];
  }

  get continentDataSource(): MatTableDataSource<ContinentStats> {
    return this._continentDataSource;
  }
}
