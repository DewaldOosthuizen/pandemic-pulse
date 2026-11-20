import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { timeout } from 'rxjs';
import { map, take, catchError } from 'rxjs/operators';

import { getLogger } from '../../../config/loggerConfig';
import { AppConfig } from '../../../environments/environment';
import { ApiResponse } from '../../common/interfaces/api-response.interface';
import { AppHttpService } from '../../common/providers/app-http.service';
import { HistoricalStats } from '../interface/historical-stats.interface';
import { ContinentStats } from '../interface/continentStatsPayload';
import { Stats } from '../interface/statsPayload';
import { StatsQuery } from '../query/stats.query';
import {
  sortContinentStats,
  sortCountryStats,
} from '../utils/stats-sorting.util';

const log = getLogger('stats.service.ts');

@Injectable({ providedIn: 'root' })
export class StatsService {
  constructor(
    private readonly http: HttpClient,
    private readonly appHttp: AppHttpService,
    private readonly statsQuery: StatsQuery,
  ) {
    // No HTTP calls here. Data loading is deferred to init() so that
    // the service can be injected without triggering network activity.
    this.httpTimeoutMs = this.getHttpTimeoutMs();
  }

  private readonly httpTimeoutMs: number;

  private getHttpTimeoutMs(): number {
    // Fail fast if backend is unreachable rather than hanging forever.
    // Backend start failures (e.g. missing uuid) leave the request hanging.
    if (AppConfig.env === 'PROD') {
      return 30_000; // 30s in production — be tolerant of mobile networks
    }
    return 12_000; // 12s in dev — enough for localhost, fast failure if down
  }

  private continentStatsLoading = false;

  init(): void {
    this.statsQuery
      .selectLoaded()
      .pipe(take(1))
      .subscribe((loaded) => {
        if (!loaded) {
          this.setStatsForContinents();
        }
      });
  }

  setStatsForContinents(): void {
    if (this.continentStatsLoading) {
      return;
    }

    this.continentStatsLoading = true;
    this.statsQuery.setLoaded(false);
    this.statsQuery.setResult(null);
    this.getCovidContinentStats().subscribe({
      next: (value) => {
        const continentResults = sortContinentStats(value);
        this.statsQuery.setResult(continentResults);
        this.statsQuery.setLoaded(true);
        this.continentStatsLoading = false;
      },
      error: (err: HttpErrorResponse) => {
        log.error(() => `Failed to get stats for continents: ${err.message}`);
        this.statsQuery.setError('Failed to get stats for continents');
        this.statsQuery.setLoaded(true);
        this.continentStatsLoading = false;
      },
    });
  }

  getAllCovidStatsPerCountry(): Observable<Stats[]> {
    return this.http
      .get<ApiResponse<Stats[]>>(
        `${AppConfig.serviceBasePaths.backend}/stats/country`,
        this.appHttp.defaultGetOptions,
      )
      .pipe(
        timeout(this.httpTimeoutMs),
        map((response) =>
          response.status === 200
            ? sortCountryStats(response.payload ?? [])
            : [],
        ),
        catchError((err) => {
          log.error(
            () => `getAllCovidStatsPerCountry failed: ${err instanceof Error ? err.message : String(err)}`,
            err instanceof Error ? err : undefined,
          );
          return of([]);
        }),
      );
  }

  getAllCovidStats(): Observable<Stats> {
    return this.http
      .get<ApiResponse<Stats>>(
        `${AppConfig.serviceBasePaths.backend}/stats/all`,
        this.appHttp.defaultGetOptions,
      )
      .pipe(
        timeout(this.httpTimeoutMs),
        map((response) =>
          response.status === 200
            ? (response.payload ?? new Stats())
            : new Stats(),
        ),
        catchError((err) => {
          log.error(
            () => `getAllCovidStats failed: ${err instanceof Error ? err.message : String(err)}`,
            err instanceof Error ? err : undefined,
          );
          return of(new Stats());
        }),
      );
  }

  getCovidHistoricalStatsForCountry(
    country: string,
    days: number,
  ): Observable<HistoricalStats> {
    const options = {
      headers: new HttpHeaders()
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json'),
      params: new HttpParams()
        .set('ts', new Date().getTime().toString())
        .set('country', country)
        .set('days', days ? days.toString() : 'all'),
      withCredentials: false,
    };

    return this.http
      .get<ApiResponse<HistoricalStats>>(
        `${AppConfig.serviceBasePaths.backend}/stats/historical`,
        options,
      )
      .pipe(
        timeout(this.httpTimeoutMs),
        map((response) =>
          response.status === 200
            ? (response.payload ?? createEmptyHistoricalStats())
            : createEmptyHistoricalStats(),
        ),
        catchError((err) => {
          log.error(
            () =>
              `getCovidHistoricalStatsForCountry(${country}) failed: ${err instanceof Error ? err.message : String(err)}`,
            err instanceof Error ? err : undefined,
          );
          return of(createEmptyHistoricalStats());
        }),
      );
  }

  getCovidContinentStats(): Observable<ContinentStats[]> {
    const options = {
      headers: new HttpHeaders()
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json'),
      params: new HttpParams().set('ts', new Date().getTime().toString()),
      withCredentials: false,
    };

    return this.http
      .get<ApiResponse<ContinentStats[]>>(
        `${AppConfig.serviceBasePaths.backend}/stats/continents`,
        options,
      )
      .pipe(
        timeout(this.httpTimeoutMs),
        map((response) =>
          response.status === 200 ? (response.payload ?? []) : [],
        ),
        catchError((err) => {
          log.error(
            () =>
              `getCovidContinentStats failed: ${err instanceof Error ? err.message : String(err)}`,
            err instanceof Error ? err : undefined,
          );
          return of([]);
        }),
      );
  }

  get continentStats$() {
    return this.statsQuery.selectResult();
  }

  get loading$() {
    return this.statsQuery.selectLoaded().pipe(map((loaded) => !loaded));
  }

  get loaded$() {
    return this.statsQuery.selectLoaded();
  }
}

function createEmptyHistoricalStats(): HistoricalStats {
  return { country: null };
}
