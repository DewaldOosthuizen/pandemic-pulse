import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import {
  IonGrid,
  IonRow,
  IonCol,
  IonItem,
  IonInput,
  IonButton,
  IonIcon,
  IonSpinner,
} from '@ionic/angular/standalone';
import { of } from 'rxjs';

import { HistoricalStats } from '../../interface/historical-stats.interface';
import { Stats } from '../../interface/statsPayload';
import { StatsChartService } from '../../service/stats-chart.service';
import { StatsService } from '../../service/stats.service';
import { CountryStatsComponent } from './country-stats.component';
import { ChartSelectType1Component } from '../graphs-types/chart-select-type-1';
import { ExportComponent } from '../../../common/components/data-export/components/export.component';

@Component({
  selector: 'app-export-button',
  template: '',
  standalone: true,
})
class ExportButtonStubComponent {
  @Input() source: unknown;
  @Input() fileName = '';
  @Input() excludeColumn: string[] = [];
}

describe('CountryStatsComponent', () => {
  let component: CountryStatsComponent;
  let fixture: ComponentFixture<CountryStatsComponent>;
  let statsServiceSpy: jasmine.SpyObj<StatsService>;
  let statsChartServiceSpy: jasmine.SpyObj<StatsChartService>;

  const mockStats: Stats = {
    country: 'South Africa',
    countryInfo: {
      iso2: 'ZA',
      _id: 1,
      country: 'South Africa',
      iso3: 'ZAF',
      lat: -30,
      long: 25,
      flag: '',
    },
    cases: 5000,
    todayCases: 100,
    deaths: 200,
    todayDeaths: 5,
    recovered: 4500,
    todayRecovered: 50,
    active: 300,
    critical: 20,
    casesPerOneMillion: 85,
    deathsPerOneMillion: 3,
    testsPerOneMillion: 500,
    updated: Date.now(),
    tests: 30000,
    continent: 'Africa',
    population: 59000000,
    affectedCountries: 0,
  };

  const historicalStats: HistoricalStats = {
    country: 'South Africa',
    timeline: {
      cases: { '2020-01-01': 100 },
      deaths: { '2020-01-01': 10 },
      recovered: { '2020-01-01': 80 },
    },
  };

  beforeEach(async () => {
    statsServiceSpy = jasmine.createSpyObj<StatsService>('StatsService', [
      'getAllCovidStatsPerCountry',
      'getCovidHistoricalStatsForCountry',
    ]);
    statsServiceSpy.getAllCovidStatsPerCountry.and.returnValue(of([mockStats]));
    statsServiceSpy.getCovidHistoricalStatsForCountry.and.returnValue(
      of(historicalStats),
    );

    statsChartServiceSpy = jasmine.createSpyObj<StatsChartService>(
      'StatsChartService',
      ['convertHexToRgbOpacity', 'drawLineBarRadarGraph'],
    );
    statsChartServiceSpy.convertHexToRgbOpacity.and.returnValue(
      'rgba(0,0,0,0.2)',
    );
    statsChartServiceSpy.drawLineBarRadarGraph.and.returnValue(null);

    await TestBed.configureTestingModule({
      imports: [CountryStatsComponent],
      providers: [
        { provide: StatsService, useValue: statsServiceSpy },
        { provide: StatsChartService, useValue: statsChartServiceSpy },
        {
          provide: ChangeDetectorRef,
          useValue: { detectChanges: jasmine.createSpy('detectChanges') },
        },
        provideNoopAnimations(),
      ],
    })
      .overrideComponent(CountryStatsComponent, {
        remove: { imports: [ExportComponent] },
        add: { imports: [ExportButtonStubComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(CountryStatsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create without error', () => {
    expect(component).toBeTruthy();
  });

  it('loading defaults to false after stats load completes', () => {
    expect(component.loading).toBeFalse();
  });

  it('getResults exposes fetched country stats', () => {
    expect(component.getResults).toEqual([mockStats]);
    expect(component.getDataSource.data).toEqual([mockStats]);
  });

  it('getDisplayedColumns returns expected column names', () => {
    const cols = component.getDisplayedColumns;
    expect(cols).toContain('country');
    expect(cols).toContain('cases');
    expect(cols).toContain('deaths');
  });

  it('getExpandedElement loads historical stats for the selected country', () => {
    const expanded = component.getExpandedElement(mockStats);

    expect(expanded).toEqual(mockStats);
    expect(
      statsServiceSpy.getCovidHistoricalStatsForCountry,
    ).toHaveBeenCalledWith('ZA', 30);
  });

  it('applyHistoricalLastDays reloads historical data when a country is expanded', () => {
    component.getExpandedElement(mockStats);
    statsServiceSpy.getCovidHistoricalStatsForCountry.calls.reset();
    component.lastDays = 7;

    component.applyHistoricalLastDays();

    expect(
      statsServiceSpy.getCovidHistoricalStatsForCountry,
    ).toHaveBeenCalledWith('ZA', 7);
  });
});
