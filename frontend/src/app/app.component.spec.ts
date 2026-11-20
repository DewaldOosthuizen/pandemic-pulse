import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { Platform } from '@ionic/angular';

import { AppComponent } from './app.component';
import { SettingsService } from './settings/service/settings.service';
import { StatsChartService } from './stats/service/stats-chart.service';

describe('AppComponent', () => {
  let platformReadySpy: Promise<void>;
  let platformSpy: {
    ready: jasmine.Spy;
    backButton: { subscribeWithPriority: jasmine.Spy };
  };
  let settingsServiceSpy: jasmine.SpyObj<SettingsService>;
  let statsChartServiceSpy: jasmine.SpyObj<StatsChartService>;

  beforeEach(waitForAsync(() => {
    platformReadySpy = Promise.resolve();
    platformSpy = {
      ready: jasmine.createSpy('ready').and.returnValue(platformReadySpy),
      backButton: {
        subscribeWithPriority: jasmine.createSpy('subscribeWithPriority'),
      },
    };
    settingsServiceSpy = jasmine.createSpyObj('SettingsService', [
      'getTheme',
      'setTheme',
    ]);
    settingsServiceSpy.getTheme.and.returnValue(of('light'));
    statsChartServiceSpy = jasmine.createSpyObj('StatsChartService', [
      'setGlobalGraphFontColor',
    ]);

    TestBed.configureTestingModule({
      imports: [AppComponent, RouterTestingModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: Platform, useValue: platformSpy },
        { provide: SettingsService, useValue: settingsServiceSpy },
        { provide: StatsChartService, useValue: statsChartServiceSpy },
      ],
    }).compileComponents();
  }));

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize the app', waitForAsync(async () => {
    TestBed.createComponent(AppComponent);
    expect(platformSpy.ready).toHaveBeenCalled();
    await platformReadySpy;
  }));

  it('should apply the initial theme from settings', () => {
    TestBed.createComponent(AppComponent);

    expect(statsChartServiceSpy.setGlobalGraphFontColor).toHaveBeenCalledWith(
      'black',
    );
    expect(document.body.getAttribute('data-theme')).toBe('light');
  });

  it('should persist theme changes through SettingsService', () => {
    const fixture = TestBed.createComponent(AppComponent);

    fixture.componentInstance.toggleThemeMode({
      detail: { checked: true },
    } as CustomEvent<{ checked: boolean }>);

    expect(settingsServiceSpy.setTheme).toHaveBeenCalledWith('dark');
  });

  it('should not navigate home when the settings button is clicked', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const navigateToSettingsSpy = spyOn(app, 'navigateToSettings');
    const navigateToHomeSpy = spyOn(app, 'navigateToHome');

    fixture.detectChanges();
    const settingsButton = fixture.nativeElement.querySelectorAll(
      'ion-buttons ion-button',
    )[0] as HTMLElement;
    settingsButton.click();

    expect(navigateToSettingsSpy).toHaveBeenCalled();
    expect(navigateToHomeSpy).not.toHaveBeenCalled();
  });

  it('should not navigate home when the donations button is clicked', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const navigateToDonationsSpy = spyOn(app, 'navigateToDonations');
    const navigateToHomeSpy = spyOn(app, 'navigateToHome');

    fixture.detectChanges();
    const donationsButton = fixture.nativeElement.querySelectorAll(
      'ion-buttons ion-button',
    )[1] as HTMLElement;
    donationsButton.click();

    expect(navigateToDonationsSpy).toHaveBeenCalled();
    expect(navigateToHomeSpy).not.toHaveBeenCalled();
  });
});
