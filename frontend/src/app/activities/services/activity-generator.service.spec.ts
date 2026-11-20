import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppConfig } from '../../../environments/environment';
import { activityGeneratorStore } from '../state/activity-generator.state';
import { ActivityGeneratorService } from './activity-generator.service';

describe('ActivityGeneratorService', () => {
  let service: ActivityGeneratorService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ActivityGeneratorService],
    });
    service = TestBed.inject(ActivityGeneratorService);
    httpMock = TestBed.inject(HttpTestingController);
    activityGeneratorStore.reset();
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('generateActivity stores payload on success', () => {
    service.generateActivity('education', 2);

    const req = httpMock.expectOne(
      (request) =>
        request.url ===
          `${AppConfig.serviceBasePaths.backend}/activity-generator/generate` &&
        request.params.get('participants') === '2' &&
        request.params.get('type') === 'education' &&
        request.params.has('ts'),
    );
    req.flush({
      status: 200,
      message: 'ok',
      payload: {
        activity: 'Read a book',
        type: 'education',
        participants: 2,
        price: 0,
        link: '',
        key: '1',
        accessibility: 0.1,
      },
    });

    expect(activityGeneratorStore.getValue().payload?.activity).toBe(
      'Read a book',
    );
    expect(activityGeneratorStore.getValue().loaded).toBeTrue();
  });

  it('generateActivity resets state on non-200 response without throwing synchronously', () => {
    service.generateActivity('education', 1);

    const req = httpMock.expectOne((request) =>
      request.url.includes('/activity-generator/generate'),
    );

    req.flush({ status: 500, message: 'boom', payload: null });

    expect(activityGeneratorStore.getValue().loaded).toBeTrue();
    expect(activityGeneratorStore.getValue().payload).toBeNull();
  });
});
