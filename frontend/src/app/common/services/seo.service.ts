import { Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface SEOConfig {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
}

@Injectable({
  providedIn: 'root',
})
export class SEOService {
  private readonly defaultImage =
    'https://pandemicpulse.ostaranova.com/assets/icon/favicon.png';
  private readonly defaultType = 'website';
  private readonly siteName = 'Pandemic Pulse';
  private readonly baseUrl = 'https://pandemicpulse.ostaranova.com';

  constructor(
    private readonly meta: Meta,
    private readonly title: Title,
  ) {}

  updateSEO(config: SEOConfig): void {
    if (config.title) {
      this.title.setTitle(`${config.title} - ${this.siteName}`);
      this.meta.updateTag({ property: 'og:title', content: config.title });
      this.meta.updateTag({ name: 'twitter:title', content: config.title });
    }

    if (config.description) {
      this.meta.updateTag({ name: 'description', content: config.description });
      this.meta.updateTag({
        property: 'og:description',
        content: config.description,
      });
      this.meta.updateTag({
        name: 'twitter:description',
        content: config.description,
      });
    }

    if (config.keywords) {
      this.meta.updateTag({ name: 'keywords', content: config.keywords });
    }

    this.meta.updateTag({
      property: 'og:type',
      content: config.type || this.defaultType,
    });
    this.meta.updateTag({ property: 'og:site_name', content: this.siteName });
    this.meta.updateTag({
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    this.meta.updateTag({ name: 'twitter:site', content: '@pandemicpulse' });

    const imageUrl = config.image || this.defaultImage;
    this.meta.updateTag({ property: 'og:image', content: imageUrl });
    this.meta.updateTag({ name: 'twitter:image', content: imageUrl });
    this.meta.updateTag({
      property: 'og:image:alt',
      content: config.title || this.siteName,
    });

    if (config.url) {
      const fullUrl = config.url.startsWith('http')
        ? config.url
        : `${this.baseUrl}${config.url}`;
      this.meta.updateTag({ property: 'og:url', content: fullUrl });

      let canonicalLink = document.querySelector(
        'link[rel="canonical"]',
      ) as HTMLLinkElement;
      if (canonicalLink) {
        canonicalLink.href = fullUrl;
      } else {
        canonicalLink = document.createElement('link');
        canonicalLink.rel = 'canonical';
        canonicalLink.href = fullUrl;
        document.head.appendChild(canonicalLink);
      }
    }

    if (config.author) {
      this.meta.updateTag({ name: 'author', content: config.author });
      this.meta.updateTag({
        property: 'article:author',
        content: config.author,
      });
    }

    if (config.publishedTime) {
      this.meta.updateTag({
        property: 'article:published_time',
        content: config.publishedTime,
      });
    }

    if (config.modifiedTime) {
      this.meta.updateTag({
        property: 'article:modified_time',
        content: config.modifiedTime,
      });
    }

    this.addStructuredData(config);
  }

  private addStructuredData(config: SEOConfig): void {
    const existingScript = document.querySelector(
      'script[type="application/ld+json"][data-dynamic="true"]',
    );
    if (existingScript) {
      existingScript.remove();
    }

    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: this.siteName,
      description:
        config.description ||
        'Global COVID-19 monitoring dashboard with statistics, news, vaccines, and prevention guidance.',
      url: config.url ? `${this.baseUrl}${config.url}` : this.baseUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${this.baseUrl}/#/tabs/news?search={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
      publisher: {
        '@type': 'Organization',
        name: this.siteName,
        url: this.baseUrl,
      },
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-dynamic', 'true');
    script.text = JSON.stringify(structuredData);
    document.head.appendChild(script);
  }

  getStatsSEO(): SEOConfig {
    return {
      title: 'COVID-19 Statistics',
      description:
        'Real-time COVID-19 statistics including global, continental and country-specific data. Track cases, deaths, recoveries and vaccination progress.',
      keywords:
        'COVID-19 statistics, coronavirus data, global cases, vaccination progress, pandemic tracking',
      url: '/#/tabs/stats',
      type: 'website',
    };
  }

  getNewsSEO(): SEOConfig {
    return {
      title: 'COVID-19 News',
      description:
        'Latest COVID-19 news and updates from reliable sources. Stay informed about pandemic developments, health guidelines, and vaccination news.',
      keywords:
        'COVID-19 news, coronavirus updates, pandemic news, health guidelines, vaccination news',
      url: '/#/tabs/news',
      type: 'website',
    };
  }

  getAboutVirusSEO(): SEOConfig {
    return {
      title: 'About COVID-19 Virus',
      description:
        'Comprehensive information about the COVID-19 virus, its symptoms, transmission, and impact. Learn about SARS-CoV-2 and coronavirus disease.',
      keywords:
        'COVID-19 virus, SARS-CoV-2, coronavirus symptoms, virus transmission, pandemic information',
      url: '/#/about',
      type: 'article',
    };
  }

  getPreventionSEO(): SEOConfig {
    return {
      title: 'COVID-19 Prevention',
      description:
        'Essential COVID-19 prevention measures and safety guidelines. Learn how to protect yourself and others from coronavirus infection.',
      keywords:
        'COVID-19 prevention, coronavirus safety, health guidelines, mask wearing, social distancing, hand hygiene',
      url: '/#/prevention',
      type: 'article',
    };
  }

  getVaccineSEO(): SEOConfig {
    return {
      title: 'COVID-19 Vaccines',
      description:
        'Complete guide to COVID-19 vaccines, vaccination process, safety information, and frequently asked questions about coronavirus immunization.',
      keywords:
        'COVID-19 vaccine, coronavirus vaccination, vaccine safety, immunization, vaccine types',
      url: '/#/vaccine',
      type: 'article',
    };
  }

  getActivitiesSEO(): SEOConfig {
    return {
      title: 'Activity Generator',
      description:
        'Generate safe activities and entertainment ideas during the COVID-19 pandemic. Discover fun and engaging activities to do at home or safely outdoors.',
      keywords:
        'COVID-19 activities, pandemic entertainment, home activities, safe activities, lockdown ideas',
      url: '/#/activities',
      type: 'website',
    };
  }

  getDonationSEO(): SEOConfig {
    return {
      title: 'Support COVID-19 Efforts',
      description:
        'Support COVID-19 relief efforts and help fight the pandemic. Learn how to donate to causes and support the development of this information hub.',
      keywords:
        'COVID-19 donations, pandemic relief, coronavirus support, charity, solidarity fund',
      url: '/#/donate',
      type: 'website',
    };
  }
}
