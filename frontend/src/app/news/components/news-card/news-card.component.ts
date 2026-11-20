import { CommonModule } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import {
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonButton,
} from '@ionic/angular/standalone';

import { Article } from '../../interfaces/articlePayload';
import { CustomDateTimePipe } from '../../../common/pipes/customDateTime.pipe';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonButton,
    CustomDateTimePipe,
  ],
  selector: 'app-news-card',
  templateUrl: './news-card.component.html',
  styleUrls: ['./news-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsCardComponent {
  @Input() newsArticle: Article | null = null;

  trimField(value: string | null | undefined, len: number): string {
    if (value) {
      return value.length > len ? value.substr(0, len) + '...' : value;
    }

    return '';
  }
}
