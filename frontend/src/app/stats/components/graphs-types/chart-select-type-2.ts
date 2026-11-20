import { Component, EventEmitter, Input, Output, OnDestroy } from '@angular/core';
import { ChartType } from 'chart.js';
import { IonSegment, IonSegmentButton } from '@ionic/angular/standalone';

interface SegmentChangeEvent {
  detail?: { value?: string | number | null };
}

@Component({
  standalone: true,
  imports: [IonSegment, IonSegmentButton],
  selector: 'app-chart-select-type-2',
  templateUrl: './chart-select-type-2.html',
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .chart-selector-padding {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      margin: 0 auto 0.75rem auto;
    }
    ion-segment {
      width: 100%;
      max-width: 360px;
      --background: var(--color-surface);
      --color: var(--color-muted);
      --color-checked: var(--color-primary);
      border-radius: 0.5rem;
    }
    ion-segment-button {
      --color: var(--color-muted);
      --color-checked: var(--color-primary);
      --indicator-color: var(--color-primary);
      font-size: 0.8rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      min-height: 36px;
    }
  `],
})
export class ChartSelectType2Component implements OnDestroy {
  @Input() view: ChartType = 'doughnut';
  @Output() viewSelected = new EventEmitter<ChartType>();

  constructor() {}

  ngOnDestroy(): void {
    this.viewSelected.unsubscribe();
  }

  toggleView(event: SegmentChangeEvent): void {
    const selectedView = event.detail?.value;
    if (!selectedView) return;
    this.view = selectedView as ChartType;
    this.viewSelected.emit(this.view);
  }
}
