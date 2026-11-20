import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideRouter } from '@angular/router';

import { NewsQuery } from '../../query/news.query';
import { NewsService } from '../../services/news.service';
import { NewsSearchComponent } from './news-search.component';

describe('NewsSearchComponent', () => {
  let component: NewsSearchComponent;
  let fixture: ComponentFixture<NewsSearchComponent>;

  const mockNewsService = { searchNews: jasmine.createSpy('searchNews') };
  const mockNewsQuery = {
    clearStore: jasmine.createSpy('clearStore'),
    news$: { pipe: () => ({ subscribe: () => ({}) }) },
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [NewsSearchComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NewsService, useValue: mockNewsService },
        { provide: NewsQuery, useValue: mockNewsQuery },
      ],
      // Intentional: this search form uses several Ionic controls whose template contracts are not the subject of these behavior checks.
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(NewsSearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('initializes country list with All as the first option', () => {
    const [firstCountry] = component.countryList;

    expect(firstCountry).toEqual({ code: '', name: 'All' });
  });

  it('filterCountries populates matching countries after the first ignored change', () => {
    component.filterCountries({ target: { value: 'za' } });
    component.filterCountries({ target: { value: 'za' } });

    expect(component.showCountryList).toBeTrue();
    expect(
      component.filteredCountries.some((country) => country.code === 'ZA'),
    ).toBeTrue();
  });
});
