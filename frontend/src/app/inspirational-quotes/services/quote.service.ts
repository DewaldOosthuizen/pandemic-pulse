import {
  HttpClient,
  HttpParams,
  HttpHeaders,
  HttpErrorResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AppConfig } from '../../../environments/environment';
import { select } from '@ngneat/elf';
import { getLogger } from '../../../config/loggerConfig';

const log = getLogger('quote.service.ts');

import { quotesStore } from '../state/quotes.state';
import { ApiResponse } from '../../common/interfaces/api-response.interface';

interface QuoteDto {
  text: string;
  author: string;
}

type QuoteApiResult = ApiResponse<QuoteDto> | QuoteDto;

function isApiResponse(value: QuoteApiResult): value is ApiResponse<QuoteDto> {
  return 'payload' in value;
}

function isQuoteDto(value: QuoteApiResult): value is QuoteDto {
  return 'text' in value;
}

@Injectable({ providedIn: 'root' })
export class QuotesService {
  constructor(private readonly http: HttpClient) {}

  refreshAllQuotes(): void {
    const options = {
      headers: new HttpHeaders()
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json'),
      params: new HttpParams().set('ts', Date.now().toString()),
      withCredentials: false,
    };

    quotesStore.update((state) => ({
      ...state,
      loaded: false,
      text: null,
      author: null,
      error: null,
    }));

    this.http
      .get<QuoteApiResult>(
        `${AppConfig.serviceBasePaths.backend}/quotes/inspirational-quotes`,
        options,
      )
      .subscribe({
        next: (response) => {
          const quote = this.extractQuote(response);
          if (quote?.text) {
            quotesStore.update((state) => ({
              ...state,
              loaded: true,
              text: quote.text,
              author: quote.author,
              error: null,
            }));
          } else {
            quotesStore.update((state) => ({
              ...state,
              loaded: true,
              text: null,
              author: null,
              error: null,
            }));
          }
        },
        error: (err: HttpErrorResponse) => {
          log.error(() => `refreshAllQuotes failed: ${err.message}`);
          quotesStore.update((state) => ({
            ...state,
            loaded: true,
            text: null,
            author: null,
            error: err.message ?? 'Failed to load quote',
          }));
        },
      });
  }

  get quote$() {
    return quotesStore.pipe(select((state) => state));
  }

  private extractQuote(
    response: QuoteApiResult | null | undefined,
  ): QuoteDto | null {
    if (!response) {
      return null;
    }

    if (isApiResponse(response)) {
      return response.payload ?? null;
    }

    if (isQuoteDto(response)) {
      return response;
    }

    return null;
  }
}
