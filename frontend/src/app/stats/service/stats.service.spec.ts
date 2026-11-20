import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { of } from 'rxjs';

import { AppHttpService } from '../../common/providers/app-http.service';
import { ContinentStats } from '../interface/continentStatsPayload';
import { HistoricalStats } from '../interface/historical-stats.interface';
import { Stats } from '../interface/statsPayload';
import { StatsQuery } from '../query/stats.query';
import { StatsService } from './stats.service';
import { StatsStore } from '../store/stats.store';
import { AppConfig } from '../../../environments/environment';

describe('StatsService', () => {
  let service: StatsService;
  let httpMock: HttpTestingController;
  let statsQuerySpy: jasmine.SpyObj<StatsQuery>;

  const backendBase = AppConfig.serviceBasePaths.backend;

  beforeEach(() => {
    statsQuerySpy = jasmine.createSpyObj('StatsQuery', [
      'setLoaded',
      'setResult',
      'setError',
      'selectResult',
      'selectLoaded',
      'selectError',
      'clearStore',
    ]);
    statsQuerySpy.selectResult.and.returnValue(of([]));
    statsQuerySpy.selectLoaded.and.returnValue(of(false));

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        StatsService,
        AppHttpService,
        { provide: StatsQuery, useValue: statsQuerySpy },
        StatsStore,
      ],
    });

    service = TestBed.inject(StatsService);
    httpMock = TestBed.inject(HttpTestingController);

    const locationReqs = httpMock.match((r) => r.url.includes('ipapi.co'));
    locationReqs.forEach((r) => r.flush({}));
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getAllCovidStatsPerCountry returns sorted array on status 200', () => {
    const mockStats: Partial<Stats>[] = [
      {
        country: 'Zimbabwe',
        countryInfo: {
          iso2: 'ZW',
          _id: 2,
          country: 'Zimbabwe',
          iso3: 'ZWE',
          lat: 0,
          long: 0,
          flag: '',
        },
        updated: Date.now(),
      },
      {
        country: 'World',
        countryInfo: {
          iso2: 'WW',
          _id: 0,
          country: 'World',
          iso3: 'WLD',
          lat: 0,
          long: 0,
          flag: '',
        },
        updated: Date.now(),
      },
      {
        country: 'Afghanistan',
        countryInfo: {
          iso2: 'AF',
          _id: 1,
          country: 'Afghanistan',
          iso3: 'AFG',
          lat: 0,
          long: 0,
          flag: '',
        },
        updated: Date.now(),
      },
    ];

    let result: Stats[] | undefined;
    service.getAllCovidStatsPerCountry().subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/country`,
    );
    req.flush({ status: 200, message: 'ok', payload: mockStats });

    expect(result).toBeDefined();
    expect(result?.map((entry) => entry.country)).toEqual([
      'Afghanistan',
      'World',
      'Zimbabwe',
    ]);
    expect(
      result?.find((entry) => entry.country === 'World')?.countryInfo.iso2,
    ).toBe('ALL');
  });

  it('getAllCovidStatsPerCountry returns [] when status != 200', () => {
    let result: Stats[] | undefined;
    service.getAllCovidStatsPerCountry().subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/country`,
    );
    req.flush({ status: 404, message: 'not found', payload: [] });

    expect(result).toEqual([]);
  });

  it('getAllCovidStatsPerCountry returns [] on HTTP error', (done) => {
    service.getAllCovidStatsPerCountry().subscribe({
      next: (result) => {
        expect(result).toEqual([]);
        done();
      },
      error: () => fail('should not propagate error after catchError is wired'),
    });

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/country`,
    );
    req.error(new ProgressEvent('error'));
  });

  it('getAllCovidStats returns payload on status 200', () => {
    const mockPayload = { country: 'World', cases: 1000 } as Partial<Stats>;
    let result: Stats | undefined;
    service.getAllCovidStats().subscribe((r) => (result = r));

    const req = httpMock.expectOne((r) => r.url === `${backendBase}/stats/all`);
    req.flush({ status: 200, message: 'ok', payload: mockPayload });

    expect(result).toEqual(mockPayload as Stats);
  });

  it('getAllCovidStats returns new Stats() when status != 200', () => {
    let result: Stats | undefined;
    service.getAllCovidStats().subscribe((r) => (result = r));

    const req = httpMock.expectOne((r) => r.url === `${backendBase}/stats/all`);
    req.flush({ status: 500, message: 'error', payload: null });

    expect(result).toBeInstanceOf(Stats);
  });

  it('getAllCovidStats returns new Stats() on HTTP 500', (done) => {
    service.getAllCovidStats().subscribe((result) => {
      expect(result).toBeInstanceOf(Stats);
      done();
    });
    const req = httpMock.expectOne((r) => r.url === `${backendBase}/stats/all`);
    req.error(new ProgressEvent('error'), {
      status: 500,
      statusText: 'Server Error',
    });
  });

  it('getCovidHistoricalStatsForCountry passes country and days as query params', () => {
    service.getCovidHistoricalStatsForCountry('South Africa', 30).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${backendBase}/stats/historical` &&
        r.params.get('country') === 'South Africa' &&
        r.params.get('days') === '30',
    );
    expect(req).toBeTruthy();
    req.flush({ status: 200, message: 'ok', payload: {} });
  });

  it('getCovidHistoricalStatsForCountry uses all when days is falsy', () => {
    service.getCovidHistoricalStatsForCountry('Germany', 0).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${backendBase}/stats/historical` &&
        r.params.get('days') === 'all',
    );
    expect(req).toBeTruthy();
    req.flush({ status: 200, message: 'ok', payload: {} });
  });

  it('getCovidHistoricalStatsForCountry returns payload on status 200', () => {
    const mockPayload: HistoricalStats = { country: 'Brazil' };
    let result: HistoricalStats | undefined;
    service
      .getCovidHistoricalStatsForCountry('Brazil', 7)
      .subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/historical`,
    );
    req.flush({ status: 200, message: 'ok', payload: mockPayload });

    expect(result).toEqual(mockPayload);
  });

  it('getCovidHistoricalStatsForCountry returns empty historical stats on non-200', () => {
    let result: HistoricalStats | undefined;
    service
      .getCovidHistoricalStatsForCountry('Brazil', 7)
      .subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/historical`,
    );
    req.flush({ status: 404, message: 'not found', payload: null });

    expect(result).toEqual({ country: null });
  });

  it('getCovidHistoricalStatsForCountry returns empty historical stats on HTTP 500', (done) => {
    service
      .getCovidHistoricalStatsForCountry('Brazil', 7)
      .subscribe((result) => {
        expect(result).toEqual({ country: null });
        done();
      });
    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/historical`,
    );
    req.error(new ProgressEvent('error'), {
      status: 500,
      statusText: 'Server Error',
    });
  });

  it('getCovidContinentStats returns continent array on 200', () => {
    const mockContinents: Partial<ContinentStats>[] = [
      { continent: 'Europe', cases: 200 },
      { continent: 'Africa', cases: 100 },
    ];
    let result: ContinentStats[] | undefined;
    service.getCovidContinentStats().subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/continents`,
    );
    req.flush({ status: 200, message: 'ok', payload: mockContinents });

    expect(result).toEqual(mockContinents as ContinentStats[]);
  });

  it('getCovidContinentStats returns [] on non-200', () => {
    let result: ContinentStats[] | undefined;
    service.getCovidContinentStats().subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/continents`,
    );
    req.flush({ status: 503, message: 'unavailable', payload: [] });

    expect(result).toEqual([]);
  });

  it('setStatsForContinents calls setLoaded(false) and setResult(null) before HTTP', () => {
    statsQuerySpy.setLoaded.calls.reset();
    statsQuerySpy.setResult.calls.reset();

    service.setStatsForContinents();

    expect(statsQuerySpy.setLoaded).toHaveBeenCalledWith(false);
    expect(statsQuerySpy.setResult).toHaveBeenCalledWith(null);

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/continents`,
    );
    req.flush({ status: 200, message: 'ok', payload: [] });
  });

  it('setStatsForContinents sorts continent results before storing them', () => {
    const mockContinents: ContinentStats[] = [
      {
        continent: 'Europe',
        cases: 200,
        updated: 0,
        deaths: 0,
        todayCases: 0,
        todayDeaths: 0,
        todayRecovered: 0,
        recovered: 0,
        active: 0,
        critical: 0,
        population: 0,
        countries: [],
      },
      {
        continent: 'Africa',
        cases: 100,
        updated: 0,
        deaths: 0,
        todayCases: 0,
        todayDeaths: 0,
        todayRecovered: 0,
        recovered: 0,
        active: 0,
        critical: 0,
        population: 0,
        countries: [],
      },
    ];

    service.setStatsForContinents();
    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/continents`,
    );
    req.flush({ status: 200, message: 'ok', payload: mockContinents });

    expect(statsQuerySpy.setResult).toHaveBeenCalledWith([
      jasmine.objectContaining({ continent: 'Africa' }),
      jasmine.objectContaining({ continent: 'Europe' }),
    ]);
    expect(statsQuerySpy.setLoaded).toHaveBeenCalledWith(true);
  });

  it('setStatsForContinents uses [] fallback on HTTP error', () => {
    statsQuerySpy.setError.calls.reset();
    statsQuerySpy.setLoaded.calls.reset();
    statsQuerySpy.setResult.calls.reset();

    service.setStatsForContinents();
    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/continents`,
    );
    req.error(new ProgressEvent('network error'));

    expect(statsQuerySpy.setError).not.toHaveBeenCalled();
    expect(statsQuerySpy.setResult).toHaveBeenCalledWith([]);
    expect(statsQuerySpy.setLoaded).toHaveBeenCalledWith(true);
  });

  it('continentStats$ getter emits via statsQuery.selectResult()', (done) => {
    statsQuerySpy.selectResult.and.returnValue(
      of([{ continent: 'Asia' } as ContinentStats]),
    );
    service.continentStats$.subscribe((val) => {
      expect(val).toBeDefined();
      done();
    });
  });

  it('loading$ getter emits the inverse of selectLoaded()', (done) => {
    statsQuerySpy.selectLoaded.and.returnValue(of(true));
    service.loading$.subscribe((val) => {
      expect(val).toBeFalse();
      done();
    });
  });

  it('loaded$ getter emits directly from selectLoaded()', (done) => {
    statsQuerySpy.selectLoaded.and.returnValue(of(true));
    service.loaded$.subscribe((val) => {
      expect(val).toBeTrue();
      done();
    });
  });

  it('init triggers setStatsForContinents() when selectLoaded emits false', () => {
    statsQuerySpy.selectLoaded.and.returnValue(of(false));
    statsQuerySpy.setLoaded.calls.reset();
    statsQuerySpy.setResult.calls.reset();

    service.init();

    expect(statsQuerySpy.setLoaded).toHaveBeenCalledWith(false);
    expect(statsQuerySpy.setResult).toHaveBeenCalledWith(null);

    const req = httpMock.expectOne(
      (r) => r.url === `${backendBase}/stats/continents`,
    );
    req.flush({ status: 200, message: 'ok', payload: [] });
  });

  it('init does not trigger an HTTP call when selectLoaded emits true', () => {
    statsQuerySpy.selectLoaded.and.returnValue(of(true));
    statsQuerySpy.setLoaded.calls.reset();

    service.init();

    httpMock.expectNone((r) => r.url.includes('/stats/continents'));
    expect(statsQuerySpy.setLoaded).not.toHaveBeenCalled();
  });
});
