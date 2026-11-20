import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { QuotesService } from './quote.service';
import { quotesStore, clearStore } from '../state/quotes.state';

describe('QuotesService', () => {
  let service: QuotesService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    clearStore();

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [QuotesService],
    });

    service = TestBed.inject(QuotesService);
    httpMock = TestBed.inject(HttpTestingController);

    // Flush the init-triggered refreshAllQuotes() call
    service.refreshAllQuotes();
    const initReqs = httpMock.match((r) =>
      r.url.includes('/quotes/inspirational-quotes'),
    );
    initReqs.forEach((r) =>
      r.flush({
        status: 200,
        message: 'ok',
        payload: { text: 'init', author: 'init' },
      }),
    );
  });

  afterEach(() => {
    httpMock.verify();
    clearStore();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('refreshAllQuotes: maps wrapped payload response into store', (done) => {
    clearStore();

    service.refreshAllQuotes();

    const req = httpMock.expectOne((r) =>
      r.url.includes('/quotes/inspirational-quotes'),
    );
    req.flush({
      status: 200,
      message: 'ok',
      payload: { text: 'wrapped', author: 'api' },
    });

    setTimeout(() => {
      const state = quotesStore.getValue();
      expect(state.loaded).toBeTrue();
      expect(state.text).toBe('wrapped');
      expect(state.author).toBe('api');
      done();
    }, 0);
  });

  it('refreshAllQuotes: maps raw quote response into store', (done) => {
    clearStore();

    service.refreshAllQuotes();

    const req = httpMock.expectOne((r) =>
      r.url.includes('/quotes/inspirational-quotes'),
    );
    req.flush({ text: 'raw quote', author: 'backend' });

    setTimeout(() => {
      const state = quotesStore.getValue();
      expect(state.loaded).toBeTrue();
      expect(state.text).toBe('raw quote');
      expect(state.author).toBe('backend');
      done();
    }, 0);
  });

  it('refreshAllQuotes: error path — sets loaded=true and text/author remain null', (done) => {
    // Reset store to initial state
    clearStore();

    service.refreshAllQuotes();

    const req = httpMock.expectOne((r) =>
      r.url.includes('/quotes/inspirational-quotes'),
    );
    req.error(new ProgressEvent('error'), {
      status: 500,
      statusText: 'Server Error',
    });

    setTimeout(() => {
      const state = quotesStore.getValue();
      expect(state.loaded).toBeTrue();
      expect(state.text).toBeNull();
      expect(state.author).toBeNull();
      done();
    }, 0);
  });

  it('refreshAllQuotes: error path — no exception escapes on network error (status 0)', (done) => {
    clearStore();

    let exceptionEscaped = false;
    const originalOnError = window.onerror;
    window.onerror = () => {
      exceptionEscaped = true;
      return true;
    };

    service.refreshAllQuotes();

    const req = httpMock.expectOne((r) =>
      r.url.includes('/quotes/inspirational-quotes'),
    );
    req.error(new ProgressEvent('error'), {
      status: 0,
      statusText: 'Unknown Error',
    });

    setTimeout(() => {
      const state = quotesStore.getValue();
      expect(state.loaded).toBeTrue();
      expect(state.text).toBeNull();
      expect(state.author).toBeNull();
      expect(exceptionEscaped).toBeFalse();
      window.onerror = originalOnError;
      done();
    }, 0);
  });
});
