import { Injectable } from '@angular/core';
import {
  HttpHeaders,
  HttpParams,
  HttpClient,
  HttpErrorResponse,
} from '@angular/common/http';
import {
  Observable,
  ReplaySubject,
  catchError,
  of,
  OperatorFunction,
} from 'rxjs';
import { GeoLocation } from '../models';
import { getLogger } from '../../../config/loggerConfig';

const log = getLogger('app-http.service.ts');

@Injectable({ providedIn: 'root' })
export class AppHttpService {
  private readonly location$ = new ReplaySubject<GeoLocation | null>(1);
  private locationFetched = false;

  JSON_HEADERS = new HttpHeaders()
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json');

  constructor(private readonly http: HttpClient) {}

  get defaultGetOptions(): {
    headers?:
      | HttpHeaders
      | {
          [header: string]: string | string[];
        };
    observe?: 'body';
    params?:
      | HttpParams
      | {
          [param: string]: string | string[];
        };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  } {
    return {
      headers: this.JSON_HEADERS,
      params: new HttpParams().set('ts', this.timeStampParam),
      withCredentials: false,
    };
  }

  get defaultGetOptionsAsResponse(): {
    headers?:
      | HttpHeaders
      | {
          [header: string]: string | string[];
        };
    observe: 'response';
    params?:
      | HttpParams
      | {
          [param: string]: string | string[];
        };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  } {
    return {
      headers: this.JSON_HEADERS,
      observe: 'response',
      params: new HttpParams().set('ts', this.timeStampParam),
      withCredentials: false,
    };
  }

  get defaultOptions(): {
    headers?:
      | HttpHeaders
      | {
          [header: string]: string | string[];
        };
    observe?: 'body';
    params?:
      | HttpParams
      | {
          [param: string]: string | string[];
        };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  } {
    return {
      headers: this.JSON_HEADERS,
      withCredentials: false,
    };
  }

  get defaultOptionsAsResponse(): {
    headers?:
      | HttpHeaders
      | {
          [header: string]: string | string[];
        };
    observe: 'response';
    params?:
      | HttpParams
      | {
          [param: string]: string | string[];
        };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  } {
    return {
      headers: this.JSON_HEADERS,
      observe: 'response',
      withCredentials: false,
    };
  }

  defaultOptionsForCreateProcess(claimTheTask: string): {
    headers?:
      | HttpHeaders
      | {
          [header: string]: string | string[];
        };
    observe: 'response';
    params?:
      | HttpParams
      | {
          [param: string]: string | string[];
        };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  } {
    return {
      headers: this.JSON_HEADERS,
      observe: 'response',
      params: new HttpParams().set('claimTheTask', claimTheTask),
      withCredentials: false,
    };
  }

  get timeStampParam(): string {
    return Date.now().toString();
  }

  getOptionsWithParams(extra: { [key: string]: string }): {
    headers?:
      | HttpHeaders
      | {
          [header: string]: string | string[];
        };
    observe?: 'body';
    params?:
      | HttpParams
      | {
          [param: string]: string | string[];
        };
    reportProgress?: boolean;
    responseType?: 'json';
    withCredentials?: boolean;
  } {
    const base = this.defaultGetOptions;
    let params = (base.params as HttpParams) ?? new HttpParams();
    Object.entries(extra).forEach(([k, v]) => params = params.set(k, v));
    return { ...base, params };
  }

  handleError<T>(context: string, fallback: T): OperatorFunction<T, T> {
    return catchError((err: HttpErrorResponse) => {
      log.error(`${context} — HTTP ${err.status}: ${err.message}`);
      return of(fallback);
    });
  }

  getLocation$(): Observable<GeoLocation | null> {
    if (!this.locationFetched) {
      this.locationFetched = true;
      const options = {
        headers: new HttpHeaders()
          .set('Content-Type', 'application/json')
          .set('Accept', 'application/json'),
        withCredentials: false,
      };

      this.http
        .get<GeoLocation>('https://ipapi.co/json/', options)
        .pipe(catchError(() => of(null)))
        .subscribe((loc) => {
          this.location$.next(loc);
        });
    }

    return this.location$.asObservable();
  }
}
