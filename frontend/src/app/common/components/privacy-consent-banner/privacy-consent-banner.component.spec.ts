import { BehaviorSubject } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PrivacyConsentBannerComponent } from './privacy-consent-banner.component';
import { PrivacyConsentService } from '../../services/privacy-consent.service';

describe('PrivacyConsentBannerComponent', () => {
  let component: PrivacyConsentBannerComponent;
  let fixture: ComponentFixture<PrivacyConsentBannerComponent>;
  let consentServiceSpy: jasmine.SpyObj<PrivacyConsentService>;
  let consentGiven$: BehaviorSubject<boolean>;

  beforeEach(async () => {
    consentGiven$ = new BehaviorSubject<boolean>(false);
    consentServiceSpy = jasmine.createSpyObj<PrivacyConsentService>(
      'PrivacyConsentService',
      ['grantConsent'],
      { consentGiven$: consentGiven$ },
    );

    await TestBed.configureTestingModule({
      imports: [PrivacyConsentBannerComponent],
      providers: [
        { provide: PrivacyConsentService, useValue: consentServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PrivacyConsentBannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create without error', () => {
    expect(component).toBeTruthy();
  });

  it('banner is visible when consentGiven$ emits false', () => {
    consentGiven$.next(false);
    fixture.detectChanges();
    const banner = fixture.nativeElement.querySelector('.privacy-banner');
    expect(banner).not.toBeNull();
  });

  it('banner is hidden when consentGiven$ emits true', () => {
    consentGiven$.next(true);
    fixture.detectChanges();
    const banner = fixture.nativeElement.querySelector('.privacy-banner');
    expect(banner).toBeNull();
  });

  it('accept() calls grantConsent() once', () => {
    component.accept();
    expect(consentServiceSpy.grantConsent).toHaveBeenCalledTimes(1);
  });
});
