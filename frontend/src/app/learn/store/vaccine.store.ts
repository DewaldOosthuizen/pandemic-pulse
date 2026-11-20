import { Injectable } from '@angular/core';
import { createStore, withProps } from '@ngneat/elf';
import { withRequestsCache, withRequestsStatus } from '@ngneat/elf-requests';
import { devTools } from '@ngneat/elf-devtools';
import { VaccinePayload } from '../interfaces/vaccinePayload';

export interface VaccineState {
  loaded: boolean;
  payload: VaccinePayload | null;
  error?: string;
}

export function createInitialState(): VaccineState {
  return {
    loaded: false,
    payload: null,
    error: undefined,
  };
}

@Injectable({ providedIn: 'root' })
export class VaccineStore {
  private readonly store = createStore(
    { name: 'vaccine' },
    withProps<VaccineState>(createInitialState()),
    withRequestsStatus(),
    withRequestsCache(),
  );

  constructor() {
    devTools(this.store);
  }

  getStore() {
    return this.store;
  }

  update(partialState: Partial<VaccineState>) {
    this.store.update((state) => ({
      ...state,
      ...partialState,
    }));
  }

  getValue() {
    return this.store.getValue();
  }

  setPayload(payload: VaccinePayload | null) {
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
