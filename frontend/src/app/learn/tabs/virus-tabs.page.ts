import { Component } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonRouterOutlet,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

@Component({
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonRouterOutlet,
  ],
  selector: 'app-virus-tabs',
  templateUrl: './virus-tabs.page.html',
  styleUrls: ['./virus-tabs.page.scss'],
})
export class VirusTabsPage {
  constructor() {}
}
