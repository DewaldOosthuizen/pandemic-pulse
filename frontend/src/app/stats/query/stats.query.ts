import { Injectable } from '@angular/core';
import { select } from '@ngneat/elf';
import { Observable } from 'rxjs';
import { StatsState, StatsStore } from '../store/stats.store';
import { ContinentStats } from '../interface/continentStatsPayload';

@Injectable({ providedIn: 'root' })
export class StatsQuery {
  result$: Observable<Array<ContinentStats> | null>;
  loaded$: Observable<boolean>;
  error$: Observable<string | undefined>;

  constructor(protected store: StatsStore) {
    const elfStore = this.store.getStore();
    this.result$ = elfStore.pipe(select((state) => state.result));
    this.loaded$ = elfStore.pipe(select((state) => state.loaded));
    this.error$ = elfStore.pipe(select((state) => state.error));
  }

  setResult(result: Array<ContinentStats> | null) {
    this.store.setResult(result);
  }

  setLoaded(loaded: boolean) {
    this.store.setLoaded(loaded);
  }

  setError(error: string | undefined) {
    this.store.setError(error);
  }

  selectResult() {
    return this.result$;
  }

  selectLoaded() {
    return this.loaded$;
  }

  selectError() {
    return this.error$;
  }

  // Clear store method for cleanup on component destroy
  clearStore() {
    this.store.clearStore();
  }
}
