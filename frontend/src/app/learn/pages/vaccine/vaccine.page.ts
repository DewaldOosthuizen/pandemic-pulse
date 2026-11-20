import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  AfterViewInit,
} from '@angular/core';
import {
  IonContent,
  IonSpinner,
} from '@ionic/angular/standalone';
import { VaccineService } from '../../services/vaccine.service';
import { VaccinePayload } from '../../interfaces/vaccinePayload';
import { Subscription } from 'rxjs';
import { getLogger } from '../../../../config/loggerConfig';
import { SEOService } from '../../../common/services/seo.service';
import { VaccineQuery } from '../../query/vaccine.query';
import { VaccineCardComponent } from '../../components/vaccine-card/vaccine-card.component';

const log = getLogger('vaccine.page.ts');
@Component({
  standalone: true,
  imports: [
    IonContent,
    IonSpinner,
    VaccineCardComponent,
  ],
  selector: 'app-vaccine',
  templateUrl: './vaccine.page.html',
  styleUrls: ['./vaccine.page.scss'],
})
export class VaccinePage implements OnInit, OnDestroy, AfterViewInit {
  loading = true;
  private _subscriptions: Array<Subscription>;
  vaccinePayload: VaccinePayload = {
    source: null,
    totalCandidates: 0,
    phases: [],
    data: [],
  };

  constructor(
    private readonly vaccineService: VaccineService,
    private readonly changeDetectorRef: ChangeDetectorRef,
    private readonly seoService: SEOService,
    private readonly vaccineQuery: VaccineQuery,
  ) {
    this._subscriptions = [];
  }

  ionViewDidLoad() {
    log.info(() => 'vaccine page ionViewDidLoad');
  }

  ionViewWillEnter() {
    log.info(() => 'vaccine page ionViewWillEnter');
  }

  ionViewDidEnter() {
    log.info(() => 'vaccine page ionViewDidEnter');
    // Update SEO for vaccine page
    this.seoService.updateSEO(this.seoService.getVaccineSEO());
  }

  ionViewWillLeave() {
    log.info(() => 'vaccine page ionViewWillLeave');
  }

  ionViewDidLeave() {
    log.info(() => 'vaccine page ionViewDidLeave');
  }

  ionViewWillUnload() {
    log.info(() => 'vaccine page ionViewWillUnload');
  }

  ngOnInit(): void {
    this.vaccineService.init();
    this.listenToVaccineChanges();
  }

  ngOnDestroy(): void {
    log.info(() => 'Unsubscribing from vaccine page subscriptions');
    this._subscriptions.forEach((val) => val.unsubscribe());
    this.vaccineQuery.clearStore();
  }

  ngAfterViewInit(): void {
    this.changeDetectorRef.detectChanges();
  }

  listenToVaccineChanges(): void {
    const vaccineSubscription = this.vaccineService.vaccine$.subscribe({
      next: (value) => {
        if (value && value.data) {
          this.vaccinePayload = value;
          this.loading = false;
        } else if (value === null) {
          // Payload is null, still loading
        }
      },
      error: (error) => {
        this.throwVaccineError(error);
      },
    });

    const loadingSubscription = this.vaccineService.loading$.subscribe({
      next: (loading) => {
        this.loading = loading;
      },
    });

    this._subscriptions.push(vaccineSubscription, loadingSubscription);
  }

  throwVaccineError(error: unknown): void {
    log.error(() => `Failed to get vaccine entries: ${String(error)}`);
    this.loading = false;
  }
}
