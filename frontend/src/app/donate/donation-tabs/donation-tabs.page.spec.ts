import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DonationTabsPage } from './donation-tabs.page';

describe('DonationTabsPage', () => {
  let component: DonationTabsPage;
  let fixture: ComponentFixture<DonationTabsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DonationTabsPage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DonationTabsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
