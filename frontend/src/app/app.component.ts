import { CommonModule } from '@angular/common';
import { Component, OnDestroy, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { Platform } from '@ionic/angular';
import {
  IonApp,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonImg,
  IonRouterOutlet,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBack,
  briefcase,
  checkmarkCircle,
  codeWorking,
  cogOutline,
  contrast,
  download,
  flask,
  handRight,
  helpCircle,
  heart,
  informationCircle,
  medkit,
  newspaper,
  search,
  settings,
  statsChart,
  telescopeOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';

import { PrivacyConsentBannerComponent } from './common/components/privacy-consent-banner/privacy-consent-banner.component';
import { FooterComponent } from './common/components/footer/footer.component';
import { SettingsService } from './settings/service/settings.service';
import { StatsChartService } from './stats/service/stats-chart.service';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    IonApp,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonImg,
    IonRouterOutlet,
    PrivacyConsentBannerComponent,
    FooterComponent,
  ],
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class AppComponent implements OnDestroy {
  showSettingSideDrawerFiller = false;
  currentYear = new Date().getFullYear();
  private readonly themeSubscription: Subscription;
  private readonly colorSchemeQuery = window.matchMedia(
    '(prefers-color-scheme: dark)',
  );
  private readonly colorSchemeChangeHandler = (event: MediaQueryListEvent) => {
    this.applyTheme(event.matches);
  };

  constructor(
    private readonly platform: Platform,
    private readonly router: Router,
    private readonly settingsService: SettingsService,
    private readonly statsChartService: StatsChartService,
  ) {
    addIcons({
      briefcase,
      'checkmark-circle': checkmarkCircle,
      'code-working': codeWorking,
      'cog-outline': cogOutline,
      contrast,
      download,
      'hand-right': handRight,
      settings,
      heart,
      medkit,
      newspaper,
      search,
      'stats-chart': statsChart,
      'help-circle': helpCircle,
      'telescope-outline': telescopeOutline,
      'arrow-back': arrowBack,
      flask,
      'information-circle': informationCircle,
    });
    this.initializeApp();
    this.colorSchemeQuery.addEventListener(
      'change',
      this.colorSchemeChangeHandler,
    );
    this.themeSubscription = this.settingsService
      .getTheme()
      .subscribe((theme) => {
        this.applyTheme(theme === 'dark');
      });
  }

  ngOnDestroy(): void {
    this.themeSubscription.unsubscribe();
    this.colorSchemeQuery.removeEventListener(
      'change',
      this.colorSchemeChangeHandler,
    );
  }

  initializeApp(): void {
    this.platform.ready().then(() => {
      // platform boot side effects intentionally minimal
    });
  }

  navigateToHome(): void {
    this.router.navigate(['/tabs/stats']);
  }

  navigateToDonations(): void {
    this.router.navigate(['/donate']);
  }

  navigateToSettings(): void {
    this.router.navigate(['/settings']);
  }

  toggleThemeMode(event: CustomEvent<{ checked: boolean }>): void {
    this.settingsService.setTheme(event.detail.checked ? 'dark' : 'light');
  }

  private applyTheme(isDarkModeEnabled: boolean): void {
    this.statsChartService.setGlobalGraphFontColor(
      isDarkModeEnabled ? '#b3b3b3' : 'black',
    );
    document.body.setAttribute(
      'data-theme',
      isDarkModeEnabled ? 'dark' : 'light',
    );
  }
}
