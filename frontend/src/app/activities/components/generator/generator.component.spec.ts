import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { ActivityPayload } from '../../interfaces/activityPayload';
import { ActivityGeneratorService } from '../../services/activity-generator.service';
import { GeneratorComponent } from './generator.component';

describe('GeneratorComponent', () => {
  let component: GeneratorComponent;
  let fixture: ComponentFixture<GeneratorComponent>;
  let activitySubject: BehaviorSubject<{
    loaded: boolean;
    payload: ActivityPayload | null;
  }>;

  const mockActivityGeneratorService = {
    activity$: undefined as unknown as BehaviorSubject<{
      loaded: boolean;
      payload: ActivityPayload | null;
    }>,
    generateActivity: jasmine.createSpy('generateActivity'),
  };

  beforeEach(waitForAsync(async () => {
    activitySubject = new BehaviorSubject<{
      loaded: boolean;
      payload: ActivityPayload | null;
    }>({
      loaded: false,
      payload: null,
    });
    mockActivityGeneratorService.activity$ = activitySubject;
    mockActivityGeneratorService.generateActivity.calls.reset();

    await TestBed.configureTestingModule({
      imports: [GeneratorComponent],
      providers: [
        {
          provide: ActivityGeneratorService,
          useValue: mockActivityGeneratorService,
        },
      ],
      // Intentional: template renders a broad Ionic surface; stubbing every ion-* control here would add noise without improving the component behavior under test.
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GeneratorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should request activity generation using the selected participant count', () => {
    component.participantCount = '3';

    component.generate();

    expect(
      mockActivityGeneratorService.generateActivity,
    ).toHaveBeenCalledOnceWith(null, 3);
  });

  it('should default to one participant when no selection exists', () => {
    component.participantCount = '';

    component.generate();

    expect(
      mockActivityGeneratorService.generateActivity,
    ).toHaveBeenCalledOnceWith(null, 1);
  });

  it('should update the selected participant count from the Ionic change event', () => {
    component.getSelectedValue({ detail: { value: '4' } });

    expect(component.participantCount).toBe('4');
  });

  it('should add a newly loaded activity to the rendered results', () => {
    const payload = {
      activity: 'Build a puzzle',
      accessibility: 0.1,
      type: 'recreational',
      participants: 2,
      price: 0,
      key: 'puzzle-1',
      link: '',
    } as ActivityPayload;

    activitySubject.next({ loaded: true, payload });
    fixture.detectChanges();

    expect(component.loading).toBeFalse();
    expect(component.finalGeneratedActivities).toEqual([payload]);
    expect(component.finalGeneratedActivities.length).toBe(1);
  });
});
