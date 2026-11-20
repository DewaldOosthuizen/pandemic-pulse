import { Component } from '@angular/core';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonRow,
} from '@ionic/angular/standalone';
import { getLogger } from '../../../../config/loggerConfig';
import { IonPage } from '../../../common/interfaces/ionPage.interface';
import { SEOService } from '../../../common/services/seo.service';

const log = getLogger('prevention.page.ts');

@Component({
  standalone: true,
  imports: [
    IonButton,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle,
    IonCol,
    IonContent,
    IonGrid,
    IonRow,
  ],
  selector: 'app-prevention',
  templateUrl: './prevention.page.html',
  styleUrls: ['./prevention.page.scss'],
})
export class PreventionPage implements IonPage {
  constructor(private readonly seoService: SEOService) {}

  ionViewDidLoad() {
    log.info(() => 'prevention page ionViewDidLoad');
  }

  ionViewWillEnter() {
    log.info(() => 'prevention page ionViewWillEnter');
  }

  ionViewDidEnter() {
    log.info(() => 'prevention page ionViewDidEnter');
    // Update SEO for prevention page
    this.seoService.updateSEO(this.seoService.getPreventionSEO());
  }

  ionViewWillLeave() {
    log.info(() => 'prevention page ionViewWillLeave');
  }

  ionViewDidLeave() {
    log.info(() => 'prevention page ionViewDidLeave');
  }

  ionViewWillUnload() {
    log.info(() => 'prevention page ionViewWillUnload');
  }
}
