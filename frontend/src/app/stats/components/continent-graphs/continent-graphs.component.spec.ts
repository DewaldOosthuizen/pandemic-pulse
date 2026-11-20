import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { of } from 'rxjs';

import { StatsChartService } from '../../service/stats-chart.service';
import { StatsService } from '../../service/stats.service';
import { ContinentGraphsComponent } from './continent-graphs.component';
import { ContinentStats } from '../../interface/continentStatsPayload';

describe('ContinentGraphsComponent', () => {
  let component: ContinentGraphsComponent;
  let fixture: ComponentFixture<ContinentGraphsComponent>;
  let statsServiceSpy: jasmine.SpyObj<StatsService>;
  let statsChartServiceSpy: jasmine.SpyObj<StatsChartService>;

  const continentStats: ContinentStats[] = [
    {
      continent: 'Africa',
      cases: 100000,
      updated: Date.now(),
      deaths: 5000,
      todayCases: 200,
      todayDeaths: 10,
      todayRecovered: 150,
      recovered: 90000,
      active: 5000,
      critical: 300,
      population: 1300000000,
      countries: ['South Africa', 'Nigeria'],
    },
  ];

  beforeEach(waitForAsync(() => {
    statsServiceSpy = jasmine.createSpyObj<StatsService>('StatsService', [], {
      continentStats$: of(continentStats),
      loading$: of(false),
    });

    statsChartServiceSpy = jasmine.createSpyObj<StatsChartService>(
      'StatsChartService',
      ['convertHexToRgbOpacity', 'drawLineBarRadarGraph'],
    );
    statsChartServiceSpy.convertHexToRgbOpacity.and.returnValue(
      'rgba(0,0,0,0.2)',
    );
    statsChartServiceSpy.drawLineBarRadarGraph.and.returnValue(null);

    TestBed.configureTestingModule({
      imports: [ContinentGraphsComponent],
      providers: [
        { provide: StatsService, useValue: statsServiceSpy },
        { provide: StatsChartService, useValue: statsChartServiceSpy },
        {
          provide: ChangeDetectorRef,
          useValue: {
            markForCheck: jasmine.createSpy('markForCheck'),
            detectChanges: jasmine.createSpy('detectChanges'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContinentGraphsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('toggleContinentStatsView updates chart type and attempts render', () => {
    component.toggleContinentStatsView('line');

    expect(component.continentStatsChartType).toBe('line');
    expect(statsChartServiceSpy.drawLineBarRadarGraph).toHaveBeenCalled();
  });
});
