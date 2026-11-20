import { Injectable } from '@angular/core';
import { select } from '@ngneat/elf';
import { Observable } from 'rxjs';
import { NewsState, NewsStore } from '../store/news.store';
import { NewsPayload } from '../interfaces/newsPayload';

@Injectable({ providedIn: 'root' })
export class NewsQuery {
  payload$: Observable<NewsPayload | null>;
  country$: Observable<string>;
  keywords$: Observable<string>;
  loaded$: Observable<boolean>;
  error$: Observable<string | undefined>;

  constructor(protected store: NewsStore) {
    const elfStore = this.store.getStore();
    this.payload$ = elfStore.pipe(select((state) => state.payload));
    this.country$ = elfStore.pipe(select((state) => state.country));
    this.keywords$ = elfStore.pipe(select((state) => state.keywords));
    this.loaded$ = elfStore.pipe(select((state) => state.loaded));
    this.error$ = elfStore.pipe(select((state) => state.error));
  }

  setPayload(payload: NewsPayload | null) {
    this.store.setPayload(payload);
  }

  setCountry(country: string) {
    this.store.setCountry(country);
  }

  setKeywords(keywords: string) {
    this.store.setKeywords(keywords);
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

  selectCountry() {
    return this.country$;
  }

  selectKeywords() {
    return this.keywords$;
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
