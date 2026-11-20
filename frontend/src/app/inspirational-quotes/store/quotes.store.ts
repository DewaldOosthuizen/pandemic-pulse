import { Injectable } from '@angular/core';
import { createStore, withProps } from '@ngneat/elf';
import { withRequestsCache, withRequestsStatus } from '@ngneat/elf-requests';
import { devTools } from '@ngneat/elf-devtools';

export interface QuotesState {
  loaded: boolean;
  text: string | null;
  author: string | null;
  error?: string;
}

export function createInitialState(): QuotesState {
  return {
    loaded: false,
    text: null,
    author: null,
    error: undefined,
  };
}

@Injectable({ providedIn: 'root' })
export class QuotesStore {
  private readonly store = createStore(
    { name: 'quotes' },
    withProps<QuotesState>(createInitialState()),
    withRequestsStatus(),
    withRequestsCache(),
  );

  constructor() {
    devTools(this.store);
  }

  getStore() {
    return this.store;
  }

  update(partialState: Partial<QuotesState>) {
    this.store.update((state) => ({
      ...state,
      ...partialState,
    }));
  }

  getValue() {
    return this.store.getValue();
  }

  setText(text: string | null) {
    this.update({ text });
  }

  setAuthor(author: string | null) {
    this.update({ author });
  }

  setQuote(text: string | null, author: string | null) {
    this.update({ text, author });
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
