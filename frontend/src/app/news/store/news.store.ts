import { Injectable } from '@angular/core';
import { createStore, withProps } from '@ngneat/elf';
import { withRequestsCache, withRequestsStatus } from '@ngneat/elf-requests';
import { devTools } from '@ngneat/elf-devtools';
import { NewsPayload } from '../interfaces/newsPayload';

export interface NewsState {
  loaded: boolean;
  payload: NewsPayload | null;
  country: string;
  keywords: string;
  error?: string;
}

export function createInitialState(): NewsState {
  return {
    loaded: false,
    payload: null,
    country: '',
    keywords: '',
    error: undefined,
  };
}

@Injectable({ providedIn: 'root' })
export class NewsStore {
  private readonly store = createStore(
    { name: 'news' },
    withProps<NewsState>(createInitialState()),
    withRequestsStatus(),
    withRequestsCache(),
  );

  constructor() {
    devTools(this.store);
  }

  getStore() {
    return this.store;
  }

  update(partialState: Partial<NewsState>) {
    this.store.update((state) => ({
      ...state,
      ...partialState,
    }));
  }

  getValue() {
    return this.store.getValue();
  }

  setPayload(payload: NewsPayload | null) {
    this.update({ payload });
  }

  setCountry(country: string) {
    this.update({ country });
  }

  setKeywords(keywords: string) {
    this.update({ keywords });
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
