import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { StatsQuery } from './stats.query';
import { StatsStore } from '../store/stats.store';
import { ContinentStats } from '../interface/continentStatsPayload';

describe('StatsQuery', () => {
  let query: StatsQuery;
  let store: StatsStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [StatsQuery, StatsStore],
    });
    query = TestBed.inject(StatsQuery);
    store = TestBed.inject(StatsStore);
    store.clearStore();
  });

  it('should be created', () => {
    expect(query).toBeTruthy();
  });

  it('selectResult: emits null from initial state', async () => {
    const val = await firstValueFrom(query.selectResult());
    expect(val).toBeNull();
  });

  it('selectLoaded: emits false from initial state', async () => {
    const val = await firstValueFrom(query.selectLoaded());
    expect(val).toBeFalse();
  });

  it('selectError: emits undefined from initial state', async () => {
    const val = await firstValueFrom(query.selectError());
    expect(val).toBeUndefined();
  });

  it('setResult: updates result observable', async () => {
    const mockData: ContinentStats[] = [
      {
        continent: 'Europe',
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
    query.setResult(mockData);
    const val = await firstValueFrom(query.selectResult());
    expect(val).toEqual(mockData);
  });

  it('setLoaded: updates loaded observable', async () => {
    query.setLoaded(true);
    const val = await firstValueFrom(query.selectLoaded());
    expect(val).toBeTrue();
  });

  it('setError: updates error observable', async () => {
    query.setError('some error');
    const val = await firstValueFrom(query.selectError());
    expect(val).toBe('some error');
  });

  it('clearStore: resets all state to initial values', async () => {
    query.setResult([
      {
        continent: 'Asia',
        cases: 500,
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
    ]);
    query.setLoaded(true);
    query.setError('error occurred');

    query.clearStore();

    const result = await firstValueFrom(query.selectResult());
    const loaded = await firstValueFrom(query.selectLoaded());
    const error = await firstValueFrom(query.selectError());

    expect(result).toBeNull();
    expect(loaded).toBeFalse();
    expect(error).toBeUndefined();
  });
});
