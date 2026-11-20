import { Component } from '@angular/core';
import { IonButton, IonContent, IonSpinner } from '@ionic/angular/standalone';
import { getLogger } from '../../../../config/loggerConfig';
import { IonPage } from '../../../common/interfaces/ionPage.interface';
import { SEOService } from '../../../common/services/seo.service';

const log = getLogger('about.page.ts');

@Component({
  standalone: true,
  imports: [IonContent, IonSpinner, IonButton],
  selector: 'app-about',
  templateUrl: './about.page.html',
  styleUrls: ['./about.page.scss'],
})
export class AboutPage implements IonPage {
  loading = false;

  constructor(private readonly seoService: SEOService) {}

  ionViewDidLoad() {
    log.info(() => 'about page ionViewDidLoad');
  }

  ionViewWillEnter() {
    log.info(() => 'about page ionViewWillEnter');
  }

  ionViewDidEnter() {
    log.info(() => 'about page ionViewDidEnter');
    // Update SEO for about virus page
    this.seoService.updateSEO(this.seoService.getAboutVirusSEO());
  }

  ionViewWillLeave() {
    log.info(() => 'about page ionViewWillLeave');
  }

  ionViewDidLeave() {
    log.info(() => 'about page ionViewDidLeave');
  }

  ionViewWillUnload() {
    log.info(() => 'about page ionViewWillUnload');
  }
}
