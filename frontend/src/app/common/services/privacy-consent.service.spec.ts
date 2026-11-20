import { TestBed } from '@angular/core/testing';
import { PrivacyConsentService } from './privacy-consent.service';

describe('PrivacyConsentService', () => {
  let service: PrivacyConsentService;
  const storageKey = 'privacy-consent-given';

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    TestBed.configureTestingModule({});
    service = TestBed.inject(PrivacyConsentService);
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('initial consentGiven$ value is false', (done) => {
    service.consentGiven$.subscribe((val) => {
      expect(val).toBeFalse();
      done();
    });
  });

  it('grantConsent() emits true', (done) => {
    let count = 0;
    service.consentGiven$.subscribe((val) => {
      count++;
      if (count === 2) {
        expect(val).toBeTrue();
        done();
      }
    });
    service.grantConsent();
  });
});
