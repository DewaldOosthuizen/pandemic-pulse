import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { LocalStorageWorker } from './local-storage.service';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private _THEME_STORAGE_NAME: string = 'covid-19-hub-theme';
  private _themeSubject: BehaviorSubject<string>;

  constructor(private readonly storageService: LocalStorageWorker) {
    let theme = storageService.get(this._THEME_STORAGE_NAME);
    if (!theme) {
      theme = 'dark';
      this.storageService.add(this._THEME_STORAGE_NAME, theme);
    }
    this._themeSubject = new BehaviorSubject(theme);
  }

  setTheme(value: string) {
    this._themeSubject.next(value);
    this.storageService.add(this._THEME_STORAGE_NAME, value);
    this.applyTheme(value === 'dark');
  }

  getTheme(): Observable<string> {
    return this._themeSubject.asObservable();
  }

  private applyTheme(isDarkModeEnabled: boolean): void {
    document.body.setAttribute(
      'data-theme',
      isDarkModeEnabled ? 'dark' : 'light',
    );
  }
}
