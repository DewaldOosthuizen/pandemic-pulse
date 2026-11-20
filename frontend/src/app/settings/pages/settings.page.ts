import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
} from '@ionic/angular/standalone';
import { arrowBack } from 'ionicons/icons';
import { SettingsService } from '../service/settings.service';
import { ToggleThemeButtonComponent } from '../components/toggle-theme-button/toggle-theme-button.component';

@Component({
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    ToggleThemeButtonComponent,
  ],
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
})
export class SettingsPage implements OnInit {
  constructor(
    public readonly settingsService: SettingsService,
    public readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.settingsService.getTheme().subscribe((theme) => {
      this.applyTheme(theme);
    });
  }

  private applyTheme(theme: string): void {
    const isDark = theme === 'dark';
    document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }
}
