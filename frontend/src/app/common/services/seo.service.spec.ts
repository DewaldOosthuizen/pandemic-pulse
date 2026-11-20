import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { SEOService, SEOConfig } from './seo.service';

describe('SEOService', () => {
  let service: SEOService;
  let titleSpy: jasmine.SpyObj<Title>;
  let metaSpy: jasmine.SpyObj<Meta>;

  beforeEach(() => {
    titleSpy = jasmine.createSpyObj('Title', ['setTitle', 'getTitle']);
    metaSpy = jasmine.createSpyObj('Meta', [
      'updateTag',
      'addTag',
      'getTag',
      'removeTag',
    ]);

    TestBed.configureTestingModule({
      providers: [
        SEOService,
        { provide: Title, useValue: titleSpy },
        { provide: Meta, useValue: metaSpy },
      ],
    });
    service = TestBed.inject(SEOService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('updateSEO: calls title.setTitle with site name suffix when title is provided', () => {
    service.updateSEO({ title: 'Test Page' });
    expect(titleSpy.setTitle).toHaveBeenCalledWith('Test Page - Pandemic Pulse');
  });

  it('updateSEO: does not call setTitle when title is omitted', () => {
    service.updateSEO({ description: 'desc only' });
    expect(titleSpy.setTitle).not.toHaveBeenCalled();
  });

  it('updateSEO: calls meta.updateTag for og:title and twitter:title when title provided', () => {
    service.updateSEO({ title: 'My Title' });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      property: 'og:title',
      content: 'My Title',
    });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      name: 'twitter:title',
      content: 'My Title',
    });
  });

  it('updateSEO: calls meta.updateTag for description-related tags when description provided', () => {
    service.updateSEO({ description: 'Some description' });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      name: 'description',
      content: 'Some description',
    });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      property: 'og:description',
      content: 'Some description',
    });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      name: 'twitter:description',
      content: 'Some description',
    });
  });

  it('updateSEO: calls meta.updateTag for keywords when provided', () => {
    service.updateSEO({ keywords: 'covid, virus' });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      name: 'keywords',
      content: 'covid, virus',
    });
  });

  it('updateSEO: always updates og:type, og:site_name, twitter:card and twitter:site', () => {
    service.updateSEO({});
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      property: 'og:type',
      content: 'website',
    });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      property: 'og:site_name',
      content: 'Pandemic Pulse',
    });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    expect(metaSpy.updateTag).toHaveBeenCalledWith({
      name: 'twitter:site',
      content: '@pandemicpulse',
    });
  });

  it('getStatsSEO: returns object with correct title and url', () => {
    const cfg: SEOConfig = service.getStatsSEO();
    expect(cfg.title).toBe('COVID-19 Statistics');
    expect(cfg.url).toBe('/#/tabs/stats');
  });

  it('getNewsSEO: returns object with correct title and url', () => {
    const cfg: SEOConfig = service.getNewsSEO();
    expect(cfg.title).toBe('COVID-19 News');
    expect(cfg.url).toBe('/#/tabs/news');
  });
});
