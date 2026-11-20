import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { of } from 'rxjs';

import { StatsPage } from './stats.page';
import { SEOService } from '../../common/services/seo.service';
import { StatsQuery } from '../query/stats.query';
import { StatsService } from '../service/stats.service';

@Component({
  selector: 'app-inspirational-quote',
  template: '',
  standalone: true,
})
class InspirationalQuoteStubComponent {}

@Component({
  selector: 'app-global-stats',
  template: '',
  standalone: true,
})
class GlobalStatsStubComponent {}

@Component({
  selector: 'app-continent-stats',
  template: '',
  standalone: true,
})
class ContinentStatsStubComponent {
  @Input() loading = false;
}

@Component({
  selector: 'app-country-stats',
  template: '',
  standalone: true,
})
class CountryStatsStubComponent {
  @Input() loading = false;
}

describe('StatsPage', () => {
  let component: StatsPage;
  let fixture: ComponentFixture<StatsPage>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [StatsPage],
      providers: [
        {
          provide: SEOService,
          useValue: {
            updateSEO: jasmine.createSpy('updateSEO'),
            getStatsSEO: () => ({}),
          },
        },
        {
          provide: StatsQuery,
          useValue: { clearStore: jasmine.createSpy('clearStore') },
        },
        {
          provide: StatsService,
          useValue: {
            init: jasmine.createSpy('init'),
            getAllCovidStatsPerCountry: jasmine.createSpy('getAllCovidStatsPerCountry').and.returnValue(of(null)),
          },
        },
      ],
    })
      .overrideComponent(StatsPage, {
        set: {
          imports: [
            InspirationalQuoteStubComponent,
            GlobalStatsStubComponent,
            ContinentStatsStubComponent,
            CountryStatsStubComponent,
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(StatsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
