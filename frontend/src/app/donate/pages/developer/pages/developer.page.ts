import { Component } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
} from '@ionic/angular/standalone';
import { SEOService } from '../../../../common/services/seo.service';
import { IonPage } from '../../../../common/interfaces/ionPage.interface';
import { DonateButtonComponent } from '../components/donate-button/donate-button.component';

@Component({
  standalone: true,
  imports: [
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    DonateButtonComponent,
  ],
  selector: 'app-developer',
  templateUrl: './developer.page.html',
  styleUrls: ['./developer.page.scss'],
})
export class DeveloperPage implements IonPage {
  constructor(private readonly seoService: SEOService) {}

  ionViewDidLoad() {}

  ionViewWillEnter() {}

  ionViewDidEnter() {
    this.seoService.updateSEO({
      title: 'Support Developer',
      description:
        'Support the development of this Pandemic Pulse application. Help keep this free resource available for everyone.',
      keywords:
        'COVID-19 app developer, support development, donation, open source',
      url: '/#/donate/developer',
      type: 'website',
    });
  }

  ionViewWillLeave() {}

  ionViewDidLeave() {}

  ionViewWillUnload() {}
}
