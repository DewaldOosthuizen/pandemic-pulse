import { Injectable, inject } from '@angular/core';
import { select } from '@ngneat/elf';
import {
  HttpClient,
  HttpParams,
  HttpHeaders,
  HttpErrorResponse,
} from '@angular/common/http';
import { AppConfig } from '../../../environments/environment';
import { newsStore } from '../state/news.state';
import { getLogger } from '../../../config/loggerConfig';
import { ApiResponse } from '../../common/interfaces/api-response.interface';
import { NewsPayload } from '../interfaces/newsPayload';

const log = getLogger('news.service.ts');

// State is now managed in ../state/news.state

@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly http = inject(HttpClient);

  get news$() {
    return newsStore.pipe(select((state) => state));
  }

  pageNews(page: number = 1) {
    const { country, keywords } = newsStore.getValue();
    this.searchNews(country, keywords, page);
  }

  searchNews(country: string, keyword: string, page: number = 1): void {
    newsStore.update((state) => ({
      ...state,
      country,
      keywords: keyword,
      loaded: false,
      payload: null,
    }));

    const options = {
      headers: new HttpHeaders()
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json'),
      params: new HttpParams()
        .set('ts', new Date().getTime().toString())
        .set('keyword', keyword)
        .set('country', country)
        .set('language', 'en')
        .set('page', page.toString()),
      withCredentials: false,
    };

    // Intentional pattern: searchNews() is a void/store-update method. Using subscribe with
    // an error callback (instead of catchError in the pipe) is deliberate here because the
    // result is written directly to the newsStore and there is no observable to return to callers.
    this.http
      .get<ApiResponse<NewsPayload>>(
        `${AppConfig.serviceBasePaths.backend}/news/search`,
        options,
      )
      .subscribe({
        next: (result) => {
          if (result.status === 200) {
            newsStore.update((state) => ({
              ...state,
              loaded: true,
              payload: result.payload ?? null,
            }));
          } else {
            log.warn(() => `Unexpected status ${result.status} from news API`);
            newsStore.update((state) => ({
              ...state,
              loaded: true,
              payload: null,
            }));
          }
        },
        error: (err: HttpErrorResponse) => {
          log.error(() => `Failed to load news: ${err.message}`);
          newsStore.update((state) => ({
            ...state,
            loaded: true,
            payload: null,
          }));
        },
      });
  }
}
