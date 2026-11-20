import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { getData } from 'country-list';
import { Subscription } from 'rxjs';
import {
  IonGrid,
  IonRow,
  IonCol,
  IonItem,
  IonInput,
  IonButton,
  IonIcon,
} from '@ionic/angular/standalone';

import { getLogger } from '../../../../config/loggerConfig';
import { CountryOption } from '../../interfaces/country-option.interface';
import { NewsService } from '../../services/news.service';
import { NewsQuery } from '../../query/news.query';

const log = getLogger('news-search.component.ts');
const ALL_COUNTRIES_OPTION: CountryOption = { code: '', name: 'All' };

type CountryFilterEvent = {
  target: {
    value?: string | null;
  };
};

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonGrid,
    IonRow,
    IonCol,
    IonItem,
    IonInput,
    IonButton,
    IonIcon,
  ],
  selector: 'app-news-search',
  templateUrl: './news-search.component.html',
  styleUrls: ['./news-search.component.scss'],
})
export class NewsSearchComponent implements OnInit, OnDestroy {
  private _loadingCountries = false;
  private _countryList: CountryOption[] = [ALL_COUNTRIES_OPTION];
  private _selectedCountry = '';
  private _searchKeyword = 'covid';
  private _filteredCountries: CountryOption[] = [];
  private _showCountryList = false;
  private _ignoreNextChange = true;
  private readonly _subscriptions: Array<Subscription>;

  constructor(
    private readonly activatedRoute: ActivatedRoute,
    private readonly newsService: NewsService,
    private readonly newsQuery: NewsQuery,
  ) {
    this._subscriptions = [];
    this.loadCountries();
  }

  ngOnInit() {
    this.loadCountries();

    this._subscriptions.push(
      this.activatedRoute.queryParams.subscribe((params) => {
        const country = params['country'];
        if (country) {
          this._selectedCountry = country;
        }
        this.getNews();
      }),
    );
  }

  ngOnDestroy(): void {
    log.info(() => 'Unsubscribing from news search subscriptions');
    this._subscriptions.forEach((val) => val.unsubscribe());
    this.newsQuery.clearStore();
  }

  searchNews(): void {
    this.getNews();
  }

  private getNews() {
    this.newsService.searchNews(this.selectedCountry, this.searchKeyword, 1);
  }

  private loadCountries() {
    this._loadingCountries = true;

    this._countryList = [
      ALL_COUNTRIES_OPTION,
      ...getCountryOptions().sort((left, right) =>
        left.name.localeCompare(right.name),
      ),
    ];
    this._loadingCountries = false;
  }

  setSelectedCountry(value: string): void {
    this._selectedCountry = value;
    this._ignoreNextChange = true;
    this._showCountryList = false;
  }

  filterCountries(ev: CountryFilterEvent) {
    const val = ev.target.value;

    if (this._ignoreNextChange) {
      this._ignoreNextChange = false;
      return;
    }

    if (val && val.trim() !== '') {
      this._showCountryList = true;
      this._filteredCountries = [...this._countryList].filter((item) => {
        return (
          item.code.toLowerCase().includes(val.toLowerCase()) ||
          item.name.toLowerCase().includes(val.toLowerCase())
        );
      });
    } else {
      this._showCountryList = false;
    }
  }

  get loadingCountries(): boolean {
    return this._loadingCountries;
  }

  get countryList(): CountryOption[] {
    return this._countryList;
  }

  get selectedCountry(): string {
    return this._selectedCountry;
  }

  set selectedCountry(value: string) {
    this._selectedCountry = value;
  }

  get searchKeyword(): string {
    return this._searchKeyword;
  }

  set searchKeyword(value: string) {
    this._searchKeyword = value;
  }

  get filteredCountries(): CountryOption[] {
    return this._filteredCountries;
  }

  get showCountryList(): boolean {
    return this._showCountryList;
  }

  get ignoreNextChange(): boolean {
    return this._ignoreNextChange;
  }
}

function getCountryOptions(): CountryOption[] {
  return getData().map(({ code, name }) => ({ code, name }));
}
