import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonRouterOutlet,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
} from '@ionic/angular/standalone';
import { arrowBack } from 'ionicons/icons';

@Component({
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonRouterOutlet,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
  ],
  selector: 'app-donation-tabs',
  templateUrl: './donation-tabs.page.html',
  styleUrls: ['./donation-tabs.page.scss'],
})
export class DonationTabsPage {
  constructor(public readonly router: Router) {}
}
