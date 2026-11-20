import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { QuoteComponent } from './quote.component';
import { QuotesService } from '../services/quote.service';
import { quotesStore, initialQuotesState } from '../state/quotes.state';

describe('QuoteComponent', () => {
  let component: QuoteComponent;
  let fixture: ComponentFixture<QuoteComponent>;

  const mockQuoteState = {
    loaded: true,
    text: 'Stay strong',
    author: 'Unknown',
    error: null,
  };
  const quoteSubject = new BehaviorSubject(mockQuoteState);

  const quoteServiceMock = {
    refreshAllQuotes: jasmine.createSpy('refreshAllQuotes'),
    get quote$() {
      return quoteSubject.asObservable();
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuoteComponent],
      providers: [
        { provide: QuotesService, useValue: quoteServiceMock },
        {
          provide: ChangeDetectorRef,
          useValue: { markForCheck: jasmine.createSpy('markForCheck') },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(QuoteComponent);
    component = fixture.componentInstance;
  });

  it('should create without error', () => {
    expect(component).toBeTruthy();
  });

  it('selectedQuote initialises with loaded:false before detectChanges', () => {
    expect(component.selectedQuote.loaded).toBeFalse();
  });

  it('subscription updates selectedQuote after detectChanges', () => {
    fixture.detectChanges();
    expect(component.selectedQuote).toEqual(mockQuoteState);
  });

  it('ngOnInit triggers refreshAllQuotes', () => {
    fixture.detectChanges();
    expect(quoteServiceMock.refreshAllQuotes).toHaveBeenCalled();
  });

  it('ngOnDestroy calls clearStore', () => {
    quotesStore.update(() => ({
      loaded: true,
      text: 'test',
      author: 'test',
      error: null,
    }));
    fixture.detectChanges();
    component.ngOnDestroy();
    expect(quotesStore.getValue()).toEqual(initialQuotesState);
  });
});
