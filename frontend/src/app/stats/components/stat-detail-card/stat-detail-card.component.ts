import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
} from '@ionic/angular/standalone';

@Component({
  standalone: true,
  imports: [CommonModule, IonCard, IonCardHeader, IonCardTitle, IonCardContent],
  selector: 'app-stat-detail-card',
  templateUrl: './stat-detail-card.component.html',
  styleUrls: ['./stat-detail-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatDetailCardComponent {
  @Input() title: string | null;
  @Input() subtitle: string | null;
  @Input() titleColor: string | null;
  @Input() subtitleColor: string | null;
  @Input() description: string | null;
  @Input() descriptionColor: string | null;

  constructor() {
    this.title = null;
    this.subtitle = null;
    this.titleColor = null;
    this.subtitleColor = null;
    this.description = null;
    this.descriptionColor = null;
  }
}
