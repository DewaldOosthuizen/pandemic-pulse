import { CommonModule } from '@angular/common';
import {
  Component,
  ViewChild,
  ChangeDetectorRef,
  OnInit,
  AfterViewInit,
  OnDestroy,
  inject,
} from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSpinner,
} from '@ionic/angular/standalone';
import {
  MatPaginatorModule,
  MatPaginator,
  PageEvent,
} from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Observable, Subscription } from 'rxjs';

import { NewsPayload } from '../../interfaces/newsPayload';
import { NewsService } from '../../services/news.service';
import { Article } from '../../interfaces/articlePayload';
import { getLogger } from '../../../../config/loggerConfig';
import { IonPage } from '../../../common/interfaces/ionPage.interface';
import { SEOService } from '../../../common/services/seo.service';
import { initialNewsState, newsStore } from '../../state/news.state';
import { NewsCardComponent } from '../../components/news-card/news-card.component';
import { NewsSearchComponent } from '../../components/news-search/news-search.component';

const log = getLogger('news.page.ts');

@Component({
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSpinner,
    MatPaginatorModule,
    NewsCardComponent,
    NewsSearchComponent,
  ],
  selector: 'app-news',
  templateUrl: 'news.page.html',
  styleUrls: ['news.page.scss'],
})
export class NewsPage implements OnInit, OnDestroy, AfterViewInit, IonPage {
  private _loadingNews: boolean = false;
  currentPage: number = 0;
  private _newsArticles: NewsPayload = {
    total_hits: 0,
    page: this.currentPage,
    total_pages: 0,
    page_size: 25,
    articles: [],
  };
  private readonly _subscriptions: Array<Subscription>;

  private dataSourceSubscription?: Subscription;
  dataSource: MatTableDataSource<Article> = new MatTableDataSource<Article>();

  @ViewChild(MatPaginator, { static: true })
  paginator!: MatPaginator;

  obs!: Observable<readonly Article[]>;

  private readonly newsService = inject(NewsService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly seoService = inject(SEOService);

  constructor() {
    this._subscriptions = [];
  }

  ionViewDidLoad() {
    log.info(() => 'news page ionViewDidLoad');
  }

  ionViewWillEnter() {
    log.info(() => 'news page ionViewWillEnter');
  }

  ionViewDidEnter() {
    log.info(() => 'news page ionViewDidEnter');
    // Update SEO for news page
    this.seoService.updateSEO(this.seoService.getNewsSEO());
  }

  ionViewWillLeave() {
    log.info(() => 'news page ionViewWillLeave');
  }

  ionViewDidLeave() {
    log.info(() => 'news page ionViewDidLeave');
  }

  ionViewWillUnload() {
    log.info(() => 'news page ionViewWillUnload');
  }

  ngOnInit() {
    this.listenToNewsChanges();
  }

  ngOnDestroy(): void {
    log.info(() => 'Unsubscribing from news page subscriptions');
    this._subscriptions.forEach((val) => val.unsubscribe());
    this.dataSourceSubscription?.unsubscribe();
    newsStore.update(() => ({ ...initialNewsState }));
  }

  ngAfterViewInit(): void {
    this.changeDetectorRef.detectChanges();
    this.dataSource.paginator = this.paginator;
  }

  listenToNewsChanges(): void {
    this.dataSource.data = [];
    const newsSubscription = this.newsService.news$.subscribe({
      next: (value) => {
        this._loadingNews = !value.loaded;
        if (value.loaded && value.payload) {
          const result = value.payload;
          if (result?.articles) {
            // First assign the payload, then update the table data
            this.newsArticles = result;
            this.dataSource.data = this.newsArticles.articles;
            this.obs = this.dataSource.connect();
            this.dataSourceSubscription = this.obs.subscribe();
            this.loadingNews = false;
          } else {
            this.throwNewsError(value);
          }
        }
      },
      error: (error) => {
        this.throwNewsError(error);
      },
    });

    this._subscriptions.push(newsSubscription);
  }

  throwNewsError(error: unknown): void {
    log.error(() => `Failed to get news entries: ${String(error)}`);
    this.loadingNews = false;
  }

  pageNews(event?: PageEvent) {
    this.currentPage = event ? event.pageIndex : 0;
    this.newsService.pageNews(this.currentPage + 1);
  }

  get loadingNews(): boolean {
    return this._loadingNews;
  }

  set loadingNews(value: boolean) {
    this._loadingNews = value;
  }

  get newsArticles(): NewsPayload {
    return this._newsArticles;
  }

  set newsArticles(value: NewsPayload) {
    this._newsArticles = value;
  }
}
