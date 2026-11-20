import { Component, OnInit } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { SEOService } from '../../../common/services/seo.service';
import { GeneratorComponent } from '../../components/generator/generator.component';

@Component({
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, GeneratorComponent],
  selector: 'app-activities',
  templateUrl: './activities.page.html',
  styleUrls: ['./activities.page.css'],
})
export class ActivitiesPage implements OnInit {
  constructor(private readonly seoService: SEOService) {}

  ngOnInit() {
    // Update SEO for activities page
    this.seoService.updateSEO(this.seoService.getActivitiesSEO());
  }
}
