import { HttpClient } from '@angular/common/http';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppHttpInterceptor } from './http.interceptor.service';

describe('AppHttpInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: HTTP_INTERCEPTORS,
          useClass: AppHttpInterceptor,
          multi: true,
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should pass a successful response through unmodified', (done: DoneFn) => {
    http.get('/test').subscribe({
      next: (response) => {
        expect(response).toEqual({ success: true });
        done();
      },
      error: () => fail('Should not have errored'),
    });

    const req = httpMock.expectOne('/test');
    req.flush({ success: true });
  });

  it('should re-throw HttpErrorResponse so the subscriber error callback fires', (done: DoneFn) => {
    let nextCalled = false;

    http.get('/test').subscribe({
      next: () => {
        nextCalled = true;
      },
      error: (err) => {
        expect(nextCalled).toBeFalse();
        expect(err.status).toBe(404);
        done();
      },
    });

    const req = httpMock.expectOne('/test');
    req.flush('Not Found', { status: 404, statusText: 'Not Found' });
  });

  it('should re-throw network errors with status 0', (done: DoneFn) => {
    http.get('/api/resource').subscribe({
      next: () => fail('Should not succeed'),
      error: (err) => {
        expect(err.status).toBe(0);
        done();
      },
    });

    const req = httpMock.expectOne('/api/resource');
    req.error(new ProgressEvent('error'), {
      status: 0,
      statusText: 'Unknown Error',
    });
  });
});
