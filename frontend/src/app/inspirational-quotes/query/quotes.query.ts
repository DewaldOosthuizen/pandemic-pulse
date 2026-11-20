import { Injectable } from '@angular/core';
import { select } from '@ngneat/elf';
import { Observable } from 'rxjs';
import { QuotesState, QuotesStore } from '../store/quotes.store';

@Injectable({ providedIn: 'root' })
export class QuotesQuery {
  text$: Observable<string | null>;
  author$: Observable<string | null>;
  loaded$: Observable<boolean>;
  error$: Observable<string | undefined>;

  constructor(protected store: QuotesStore) {
    const elfStore = this.store.getStore();
    this.text$ = elfStore.pipe(select((state) => state.text));
    this.author$ = elfStore.pipe(select((state) => state.author));
    this.loaded$ = elfStore.pipe(select((state) => state.loaded));
    this.error$ = elfStore.pipe(select((state) => state.error));
  }

  setText(text: string | null) {
    this.store.setText(text);
  }

  setAuthor(author: string | null) {
    this.store.setAuthor(author);
  }

  setQuote(text: string | null, author: string | null) {
    this.store.setQuote(text, author);
  }

  setLoaded(loaded: boolean) {
    this.store.setLoaded(loaded);
  }

  setError(error: string | undefined) {
    this.store.setError(error);
  }

  selectText() {
    return this.text$;
  }

  selectAuthor() {
    return this.author$;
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
