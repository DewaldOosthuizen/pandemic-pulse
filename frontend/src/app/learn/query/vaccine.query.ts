import { Injectable } from '@angular/core';
import { select } from '@ngneat/elf';
import { Observable } from 'rxjs';
import { VaccineState, VaccineStore } from '../store/vaccine.store';
import { VaccinePayload } from '../interfaces/vaccinePayload';

@Injectable({ providedIn: 'root' })
export class VaccineQuery {
  payload$: Observable<VaccinePayload | null>;
  loaded$: Observable<boolean>;
  error$: Observable<string | undefined>;

  constructor(protected store: VaccineStore) {
    const elfStore = this.store.getStore();
    this.payload$ = elfStore.pipe(select((state) => state.payload));
    this.loaded$ = elfStore.pipe(select((state) => state.loaded));
    this.error$ = elfStore.pipe(select((state) => state.error));
  }

  setPayload(payload: VaccinePayload | null) {
    this.store.setPayload(payload);
  }

  setLoaded(loaded: boolean) {
    this.store.setLoaded(loaded);
  }

  setError(error: string | undefined) {
    this.store.setError(error);
  }

  selectPayload() {
    return this.payload$;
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
