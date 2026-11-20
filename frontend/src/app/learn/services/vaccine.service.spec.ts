import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { AppHttpService } from '../../common/providers/app-http.service';
import { VaccineService } from './vaccine.service';
import { VaccineQuery } from '../query/vaccine.query';
import { VaccineStore } from '../store/vaccine.store';

describe('VaccineService', () => {
  let service: VaccineService;
  let httpMock: HttpTestingController;
  let vaccineQuerySpy: jasmine.SpyObj<VaccineQuery>;

  beforeEach(() => {
    vaccineQuerySpy = jasmine.createSpyObj('VaccineQuery', [
      'setLoaded',
      'setPayload',
      'setError',
      'selectPayload',
      'selectLoaded',
      'selectError',
      'clearStore',
    ]);
    vaccineQuerySpy.selectPayload.and.returnValue({
      subscribe: () => {},
    } as never);
    vaccineQuerySpy.selectLoaded.and.returnValue({
      pipe: () => ({ subscribe: () => {} }),
    } as never);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        VaccineService,
        AppHttpService,
        VaccineStore,
        { provide: VaccineQuery, useValue: vaccineQuerySpy },
      ],
    });

    service = TestBed.inject(VaccineService);
    httpMock = TestBed.inject(HttpTestingController);

    const locationReqs = httpMock.match((r) => r.url.includes('ipapi.co'));
    locationReqs.forEach((r) => r.flush({}));

    service.init();
    const initReqs = httpMock.match((r) => r.url.includes('/vaccine/vaccines'));
    initReqs.forEach((r) =>
      r.flush({ status: 200, message: 'ok', body: { payload: null } }),
    );
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getVaccines sets formatted error on non-200 response', () => {
    vaccineQuerySpy.setLoaded.calls.reset();
    vaccineQuerySpy.setError.calls.reset();

    service.getVaccines();

    const req = httpMock.expectOne((r) => r.url.includes('/vaccine/vaccines'));
    req.flush({ status: 500, message: 'error', body: { payload: null } });

    expect(vaccineQuerySpy.setError).toHaveBeenCalledWith(
      'Failed to get vaccine details: {"status":500,"message":"error","body":{"payload":null}}',
    );
    expect(vaccineQuerySpy.setLoaded).toHaveBeenCalledWith(true);
  });

  it('getVaccines sets generic error on HTTP failure', (done) => {
    vaccineQuerySpy.setLoaded.calls.reset();
    vaccineQuerySpy.setError.calls.reset();

    service.getVaccines();

    const req = httpMock.expectOne((r) => r.url.includes('/vaccine/vaccines'));
    req.error(new ProgressEvent('error'), {
      status: 500,
      statusText: 'Server Error',
    });

    setTimeout(() => {
      expect(vaccineQuerySpy.setError).toHaveBeenCalledWith(
        'Failed to get vaccine details',
      );
      expect(vaccineQuerySpy.setLoaded).toHaveBeenCalledWith(true);
      done();
    }, 0);
  });
});
