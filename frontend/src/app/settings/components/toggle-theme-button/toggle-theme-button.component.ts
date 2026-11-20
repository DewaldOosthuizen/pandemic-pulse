import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonIcon, IonItem, IonToggle } from '@ionic/angular/standalone';

import { SettingsService } from '../../service/settings.service';

interface ThemeToggleEvent {
  detail?: {
    checked?: boolean;
  };
}

@Component({
  standalone: true,
  imports: [FormsModule, IonItem, IonIcon, IonToggle],
  selector: 'app-toggle-theme-button',
  templateUrl: './toggle-theme-button.component.html',
  styleUrls: ['./toggle-theme-button.component.scss'],
})
export class ToggleThemeButtonComponent implements OnInit {
  darkModeEnabled = false;

  constructor(private readonly settingsService: SettingsService) {}

  ngOnInit(): void {
    this.settingsService.getTheme().subscribe((theme) => {
      this.darkModeEnabled = theme === 'dark';
    });
  }

  toggleThemeMode(event: ThemeToggleEvent): void {
    const theme = event.detail?.checked ? 'dark' : 'light';
    this.settingsService.setTheme(theme);
  }
}
