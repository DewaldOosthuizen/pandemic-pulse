import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { getLogger } from '../../../config/loggerConfig';

const log = getLogger('http.interceptor.service.ts');

@Injectable()
export class AppHttpInterceptor implements HttpInterceptor {
  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler,
  ): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((err: unknown) => {
        if (err instanceof HttpErrorResponse) {
          log.error(
            () => `[HTTP ${err.status}] ${err.url ?? req.url} ${err.message}`,
          );
          if (err.status === 0) {
            log.error(() => '[HTTP] Network error — no response received');
          }
        }
        return throwError(() => err);
      }),
    );
  }
}
