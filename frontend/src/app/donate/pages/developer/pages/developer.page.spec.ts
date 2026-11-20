import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { SEOService } from '../../../../common/services/seo.service';
import { DeveloperPage } from './developer.page';

describe('DeveloperPage', () => {
  let component: DeveloperPage;
  let fixture: ComponentFixture<DeveloperPage>;
  let seoServiceSpy: jasmine.SpyObj<SEOService>;

  beforeEach(waitForAsync(() => {
    seoServiceSpy = jasmine.createSpyObj<SEOService>('SEOService', [
      'updateSEO',
    ]);

    TestBed.configureTestingModule({
      imports: [DeveloperPage],
      providers: [{ provide: SEOService, useValue: seoServiceSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(DeveloperPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update SEO when the page enters', () => {
    component.ionViewDidEnter();

    expect(seoServiceSpy.updateSEO).toHaveBeenCalled();
  });
});
