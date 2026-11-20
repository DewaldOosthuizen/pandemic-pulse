import { Injectable } from '@angular/core';
import { createStore, withProps } from '@ngneat/elf';
import { withRequestsCache, withRequestsStatus } from '@ngneat/elf-requests';
import { devTools } from '@ngneat/elf-devtools';
import { ActivityPayload } from '../interfaces/activityPayload';

export interface ActivityGeneratorState {
  loaded: boolean;
  payload: ActivityPayload | null;
  error?: string;
}

export function createInitialState(): ActivityGeneratorState {
  return {
    loaded: true,
    payload: null,
    error: undefined,
  };
}

@Injectable({ providedIn: 'root' })
export class ActivityGeneratorStore {
  private readonly store = createStore(
    { name: 'activity-generator' },
    withProps<ActivityGeneratorState>(createInitialState()),
    withRequestsStatus(),
    withRequestsCache(),
  );

  constructor() {
    devTools(this.store);
  }

  getStore() {
    return this.store;
  }

  update(partialState: Partial<ActivityGeneratorState>) {
    this.store.update((state) => ({
      ...state,
      ...partialState,
    }));
  }

  getValue() {
    return this.store.getValue();
  }

  setPayload(payload: ActivityPayload | null) {
    this.update({ payload });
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
