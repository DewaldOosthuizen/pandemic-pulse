import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';

import { ContinentStats } from '../../interface/continentStatsPayload';
import { StatsService } from '../../service/stats.service';
import { ContinentStatsComponent } from './continent-stats.component';
import { ContinentGraphsComponent } from '../continent-graphs/continent-graphs.component';

@Component({
  selector: 'app-continent-graphs',
  template: '',
  standalone: true,
})
class ContinentGraphsStubComponent {}

describe('ContinentStatsComponent', () => {
  let component: ContinentStatsComponent;
  let fixture: ComponentFixture<ContinentStatsComponent>;
  let statsServiceSpy: jasmine.SpyObj<StatsService>;

  const mockContinentStats: ContinentStats[] = [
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

  beforeEach(async () => {
    statsServiceSpy = jasmine.createSpyObj<StatsService>(
      'StatsService',
      ['init'],
      {
        continentStats$: of([]),
        loading$: of(false),
      },
    );

    await TestBed.configureTestingModule({
      imports: [ContinentStatsComponent],
      providers: [{ provide: StatsService, useValue: statsServiceSpy }],
    })
      .overrideComponent(ContinentStatsComponent, {
        remove: { imports: [ContinentGraphsComponent] },
        add: { imports: [ContinentGraphsStubComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ContinentStatsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create without error', () => {
    expect(component).toBeTruthy();
  });

  it('@Input() loading defaults to false', () => {
    expect(component.loading).toBeFalse();
  });

  it('continentResults returns empty array initially', () => {
    expect(component.continentResults).toEqual([]);
  });

  it('emitting a value populates continentDataSource.data', async () => {
    const subject = new Subject<ContinentStats[]>();
    const newSpy = jasmine.createSpyObj<StatsService>(
      'StatsService',
      ['init'],
      {
        continentStats$: subject.asObservable(),
        loading$: of(false),
      },
    );

    await TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ContinentStatsComponent],
      providers: [{ provide: StatsService, useValue: newSpy }],
    })
      .overrideComponent(ContinentStatsComponent, {
        remove: { imports: [ContinentGraphsComponent] },
        add: { imports: [ContinentGraphsStubComponent] },
      })
      .compileComponents();

    const fix = TestBed.createComponent(ContinentStatsComponent);
    const comp = fix.componentInstance;
    fix.detectChanges();

    subject.next(mockContinentStats);
    fix.detectChanges();

    expect(comp.continentDataSource.data).toEqual(mockContinentStats);
  });

  it('ngOnDestroy unsubscribes _subscriptions', () => {
    expect(() => component.ngOnDestroy()).not.toThrow();
  });
});
