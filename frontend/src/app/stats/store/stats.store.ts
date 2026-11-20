import { Injectable } from '@angular/core';
import { createStore, withProps } from '@ngneat/elf';
import { withRequestsCache, withRequestsStatus } from '@ngneat/elf-requests';
import { devTools } from '@ngneat/elf-devtools';
import { ContinentStats } from '../interface/continentStatsPayload';

export interface StatsState {
  loaded: boolean;
  result: Array<ContinentStats> | null;
  error?: string;
}

export function createInitialState(): StatsState {
  return {
    loaded: false,
    result: null,
    error: undefined,
  };
}

@Injectable({ providedIn: 'root' })
export class StatsStore {
  private readonly store = createStore(
    { name: 'stats' },
    withProps<StatsState>(createInitialState()),
    withRequestsStatus(),
    withRequestsCache(),
  );

  constructor() {
    devTools(this.store);
  }

  getStore() {
    return this.store;
  }

  update(partialState: Partial<StatsState>) {
    this.store.update((state) => ({
      ...state,
      ...partialState,
    }));
  }

  getValue() {
    return this.store.getValue();
  }

  setResult(result: Array<ContinentStats> | null) {
    this.update({ result });
  }

  setLoaded(loaded: boolean) {
    this.update({ loaded });
  }

  setError(error: string | undefined) {
    this.update({ error });
  }

  // Clear store method for cleanup on component destroy
  clearStore() {
    this.update(createInitialState());
  }
}
