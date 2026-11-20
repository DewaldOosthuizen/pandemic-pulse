import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonIcon,
  IonItem,
  IonRow,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular/standalone';
import { Subscription } from 'rxjs';

import { getLogger } from '../../../../config/loggerConfig';
import { ActivityPayload } from '../../interfaces/activityPayload';
import { clearStore } from '../../state/activity-generator.state';
import { ActivityGeneratorService } from '../../services/activity-generator.service';

const log = getLogger('generator.components.ts');

interface ParticipantSelectEvent {
  detail?: {
    value?: string;
  };
}

@Component({
  standalone: true,
  imports: [
    MatTooltipModule,
    IonContent,
    IonGrid,
    IonRow,
    IonCol,
    IonItem,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonIcon,
    IonSpinner,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
  ],
  selector: 'app-activity-generator',
  templateUrl: './generator.component.html',
  styleUrls: ['./generator.component.scss'],
})
export class GeneratorComponent implements OnInit, OnDestroy {
  loading = false;
  participantCount = '1';
  private _generateCount = 1;
  private readonly _generateMaxCount = 3;
  listOfResults: ActivityPayload[];
  finalGeneratedActivities: ActivityPayload[];
  private readonly _subscriptions: Subscription[];

  constructor(private readonly service: ActivityGeneratorService) {
    this._subscriptions = [];
    this.listOfResults = [];
    this.finalGeneratedActivities = [];
  }

  ngOnInit(): void {
    this.listenToNewsChanges();
  }

  ngOnDestroy(): void {
    log.info(() => 'Unsubscribing from activity generator subscriptions');
    this._subscriptions.forEach((val) => val.unsubscribe());
    clearStore();
  }

  listenToNewsChanges(): void {
    const newsSubscription = this.service.activity$.subscribe({
      next: (value) => {
        this.loading = !value.loaded;

        if (value.loaded && value.payload) {
          const result = value.payload;
          if (result) {
            if (
              !this.listOfResults.some(
                (val) => val.activity === result.activity,
              ) ||
              this._generateCount === this._generateMaxCount
            ) {
              this._generateCount = 0;
              this.listOfResults.unshift(result);
              this.finalGeneratedActivities = [
                ...new Map(
                  this.listOfResults.map((item) => [item.activity, item]),
                ).values(),
              ];
              this.loading = false;
            } else {
              this.generate();
            }
          } else {
            this.throwError(value);
          }
        }
      },
      error: (error) => {
        this.throwError(error);
      },
    });

    this._subscriptions.push(newsSubscription);
  }

  throwError(error: unknown): void {
    log.error(() => `Failed to get activity: ${String(error)}`);
    this.loading = false;
  }

  getSelectedValue(event: ParticipantSelectEvent): void {
    this.participantCount = event.detail?.value ?? '1';
  }

  generate(): void {
    this._generateCount++;
    this.service.generateActivity(
      null,
      this.participantCount ? Number(this.participantCount) : 1,
    );
  }
}
