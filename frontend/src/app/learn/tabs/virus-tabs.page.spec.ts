import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VirusTabsPage } from './virus-tabs.page';

describe('VirusTabsPage', () => {
  let component: VirusTabsPage;
  let fixture: ComponentFixture<VirusTabsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VirusTabsPage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(VirusTabsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
