import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { IonSpinner } from '@ionic/angular/standalone';
import { Subscription } from 'rxjs';
import { clearStore } from '../state/quotes.state';
import { QuotesService } from '../services/quote.service';

@Component({
  standalone: true,
  imports: [IonSpinner],
  selector: 'app-inspirational-quote',
  templateUrl: './quote.component.html',
  styleUrls: ['./quote.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuoteComponent implements OnInit, OnDestroy {
  selectedQuote: {
    loaded: boolean;
    text: string | null;
    author: string | null;
    error: string | null;
  } = { loaded: false, text: null, author: null, error: null };
  private quoteSubscription?: Subscription;

  constructor(
    public quoteService: QuotesService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.quoteService.refreshAllQuotes();
    this.quoteSubscription = this.quoteService.quote$.subscribe((quote) => {
      this.selectedQuote = quote;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy() {
    this.quoteSubscription?.unsubscribe();
    clearStore();
  }
}
