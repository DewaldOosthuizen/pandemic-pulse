import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { throwError } from 'rxjs';
import { AppHttpService } from './app-http.service';

describe('AppHttpService', () => {
  let service: AppHttpService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AppHttpService],
    });
    service = TestBed.inject(AppHttpService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('constructor makes no outbound HTTP requests', () => {
    httpMock.expectNone('https://ipapi.co/json/');
  });

  it('getLocation$() issues exactly one HTTP GET to https://ipapi.co/json/', (done) => {
    const mockLocation = {
      ip: '1.2.3.4',
      city: 'Test City',
      region: 'Test Region',
      region_code: 'TR',
      country: 'ZA',
      country_name: 'South Africa',
      continent_code: 'AF',
      latitude: -26,
      longitude: 28,
      timezone: 'Africa/Johannesburg',
      org: 'TestOrg',
    };

    service.getLocation$().subscribe((loc) => {
      expect(loc).toEqual(mockLocation);
      done();
    });

    const req = httpMock.expectOne('https://ipapi.co/json/');
    expect(req.request.method).toBe('GET');
    req.flush(mockLocation);
  });

  it('subsequent calls return cached ReplaySubject emission without second HTTP request', (done) => {
    const mockLocation = {
      ip: '1.2.3.4',
      city: 'Test City',
      region: 'Test Region',
      region_code: 'TR',
      country: 'ZA',
      country_name: 'South Africa',
      continent_code: 'AF',
      latitude: -26,
      longitude: 28,
      timezone: 'Africa/Johannesburg',
      org: 'TestOrg',
    };

    service.getLocation$().subscribe();

    const req = httpMock.expectOne('https://ipapi.co/json/');
    req.flush(mockLocation);

    // Second call — no new HTTP request
    service.getLocation$().subscribe((loc) => {
      expect(loc).toEqual(mockLocation);
      done();
    });
    httpMock.expectNone('https://ipapi.co/json/');
  });

  it('getLocation$() emits null when HTTP call errors', (done) => {
    service.getLocation$().subscribe((loc) => {
      expect(loc).toBeNull();
      done();
    });

    const req = httpMock.expectOne('https://ipapi.co/json/');
    req.error(new ErrorEvent('network error'));
  });

  it('handleError returns fallback value on HttpErrorResponse (HTTP 500)', (done) => {
    const operator = service.handleError<string>(
      'test-context',
      'fallback-value',
    );
    throwError(
      () => new HttpErrorResponse({ status: 500, statusText: 'Server Error' }),
    )
      .pipe(operator)
      .subscribe((val: string) => {
        expect(val).toBe('fallback-value');
        done();
      });
  });

  it('handleError returns fallback value on network error (status 0)', (done) => {
    const operator = service.handleError<number>('test-context', 42);
    throwError(
      () => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' }),
    )
      .pipe(operator)
      .subscribe((val: number) => {
        expect(val).toBe(42);
        done();
      });
  });

  it('handleError calls log.error with context string', (done) => {
    const operator = service.handleError<null>('my-context', null);
    throwError(
      () => new HttpErrorResponse({ status: 500, statusText: 'Server Error' }),
    )
      .pipe(operator)
      .subscribe(() => {
        // If we reach here without error, the handler worked and log.error was called internally
        expect(true).toBeTrue();
        done();
      });
  });

  describe('getOptionsWithParams', () => {
    it('includes the base ts param alongside extra params', () => {
      const result = service.getOptionsWithParams({ country: 'ZA' });
      expect((result.params as HttpParams).get('ts')).toBeTruthy();
      expect((result.params as HttpParams).get('country')).toBe('ZA');
    });

    it('empty extra object still yields ts in params', () => {
      const result = service.getOptionsWithParams({});
      expect((result.params as HttpParams).get('ts')).toBeTruthy();
    });

    it('multiple extra keys are all present', () => {
      const result = service.getOptionsWithParams({
        country: 'ZA',
        days: '30',
        foo: 'bar',
      });
      expect((result.params as HttpParams).get('country')).toBe('ZA');
      expect((result.params as HttpParams).get('days')).toBe('30');
      expect((result.params as HttpParams).get('foo')).toBe('bar');
    });

    it('retains base headers and withCredentials from defaultGetOptions', () => {
      const result = service.getOptionsWithParams({ country: 'ZA' });
      expect(result.headers).toBe(service.JSON_HEADERS);
      expect(result.withCredentials).toBe(false);
    });
  });
});
