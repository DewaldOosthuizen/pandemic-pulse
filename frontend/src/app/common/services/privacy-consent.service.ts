import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

const PRIVACY_CONSENT_STORAGE_KEY = 'privacy-consent-given';

@Injectable({ providedIn: 'root' })
export class PrivacyConsentService {
  readonly consentGiven$ = new BehaviorSubject<boolean>(
    this.getStoredConsent(),
  );

  grantConsent(): void {
    this.setStoredConsent(true);
    this.consentGiven$.next(true);
  }

  private getStoredConsent(): boolean {
    try {
      return localStorage.getItem(PRIVACY_CONSENT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private setStoredConsent(consentGiven: boolean): void {
    try {
      localStorage.setItem(PRIVACY_CONSENT_STORAGE_KEY, String(consentGiven));
    } catch {
      // Ignore storage failures and keep the in-memory state updated.
    }
  }
}
