import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { of } from 'rxjs';

import { SettingsService } from '../../service/settings.service';
import { ToggleThemeButtonComponent } from './toggle-theme-button.component';

describe('ToggleThemeButtonComponent', () => {
  let component: ToggleThemeButtonComponent;
  let fixture: ComponentFixture<ToggleThemeButtonComponent>;
  let settingsServiceSpy: jasmine.SpyObj<SettingsService>;

  beforeEach(waitForAsync(() => {
    settingsServiceSpy = jasmine.createSpyObj<SettingsService>(
      'SettingsService',
      ['setTheme', 'getTheme'],
    );
    settingsServiceSpy.getTheme.and.returnValue(of('dark'));

    TestBed.configureTestingModule({
      imports: [ToggleThemeButtonComponent],
      providers: [{ provide: SettingsService, useValue: settingsServiceSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(ToggleThemeButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reflect the dark theme from settings', () => {
    expect(component.darkModeEnabled).toBeTrue();
  });

  it('should persist dark theme when toggle is checked', () => {
    component.toggleThemeMode({ detail: { checked: true } });

    expect(settingsServiceSpy.setTheme).toHaveBeenCalledOnceWith('dark');
  });

  it('should persist light theme when toggle is unchecked', () => {
    component.toggleThemeMode({ detail: { checked: false } });

    expect(settingsServiceSpy.setTheme).toHaveBeenCalledOnceWith('light');
  });
});
