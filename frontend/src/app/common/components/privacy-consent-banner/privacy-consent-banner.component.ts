import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { PrivacyConsentService } from '../../services/privacy-consent.service';

@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'app-privacy-consent-banner',
  template: `
    @if ((privacyConsent.consentGiven$ | async) === false) {
      <div class="privacy-banner">
        <p>
          This app uses your IP address to detect your location for COVID-19
          statistics. By clicking "Accept", you consent to this data being sent
          to a third-party geolocation API (ipapi.co).
        </p>
        <button (click)="accept()">Accept</button>
      </div>
    }
  `,
  styles: [
    `
      .privacy-banner {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background: var(--color-text);
        color: var(--color-surface);
        padding: 16px;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      button {
        background: var(--color-primary);
        color: var(--color-surface);
        border: none;
        padding: 8px 16px;
        cursor: pointer;
        border-radius: var(--radius-sm);
        white-space: nowrap;
        font-weight: 500;
      }
    `,
  ],
})
export class PrivacyConsentBannerComponent {
  constructor(public readonly privacyConsent: PrivacyConsentService) {}

  accept(): void {
    this.privacyConsent.grantConsent();
  }
}
