import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { Stats } from '../../interface/statsPayload';
import { StatsChartService } from '../../service/stats-chart.service';
import { StatsService } from '../../service/stats.service';
import { GlobalStatsComponent } from './global-stats.component';

describe('GlobalStatsComponent', () => {
  let component: GlobalStatsComponent;
  let fixture: ComponentFixture<GlobalStatsComponent>;
  let statsServiceSpy: jasmine.SpyObj<StatsService>;
  let statsChartServiceSpy: jasmine.SpyObj<StatsChartService>;

  const mockStats: Stats = {
    country: 'Global',
    countryInfo: {
      iso2: '',
      _id: 0,
      country: 'Global',
      iso3: '',
      lat: 0,
      long: 0,
      flag: '',
    },
    cases: 1000000,
    todayCases: 5000,
    deaths: 50000,
    todayDeaths: 200,
    recovered: 900000,
    todayRecovered: 4000,
    active: 50000,
    critical: 2000,
    casesPerOneMillion: 130,
    deathsPerOneMillion: 6,
    testsPerOneMillion: 1000,
    updated: Date.now(),
    tests: 5000000,
    continent: '',
    population: 7800000000,
    affectedCountries: 200,
  };

  beforeEach(async () => {
    statsServiceSpy = jasmine.createSpyObj<StatsService>('StatsService', [
      'getAllCovidStats',
    ]);
    statsServiceSpy.getAllCovidStats.and.returnValue(of(mockStats));

    statsChartServiceSpy = jasmine.createSpyObj<StatsChartService>(
      'StatsChartService',
      ['convertHexToRgbOpacity', 'drawPieGraph'],
    );
    statsChartServiceSpy.convertHexToRgbOpacity.and.returnValue(
      'rgba(0,0,0,0.7)',
    );
    statsChartServiceSpy.drawPieGraph.and.returnValue(null);

    await TestBed.configureTestingModule({
      imports: [GlobalStatsComponent],
      providers: [
        { provide: StatsService, useValue: statsServiceSpy },
        { provide: StatsChartService, useValue: statsChartServiceSpy },
        {
          provide: ChangeDetectorRef,
          useValue: { detectChanges: jasmine.createSpy('detectChanges') },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalStatsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create without error', () => {
    expect(component).toBeTruthy();
  });

  it('loading defaults to false after initial fetch resolves', () => {
    expect(component.loading).toBeFalse();
  });

  it('getGlobalStats sets allResults via StatsService', () => {
    component.getGlobalStats();

    expect(component.allResults).toEqual(mockStats);
  });

  it('toggleGlobalStatsView updates the chart type and re-renders', () => {
    component.toggleGlobalStatsView('pie');

    expect(component.globalStatsChartType).toBe('pie');
    expect(statsChartServiceSpy.drawPieGraph).toHaveBeenCalled();
  });

  it('ngOnDestroy unsubscribes without error', () => {
    expect(() => component.ngOnDestroy()).not.toThrow();
  });
});
