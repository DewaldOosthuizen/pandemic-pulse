import { StatsCountryInfo } from './statsCountryInfoPayload';

export class Stats {
  country!: string;
  countryInfo!: StatsCountryInfo;
  cases!: number;
  todayCases!: number;
  deaths!: number;
  todayDeaths!: number;
  recovered!: number;
  todayRecovered!: number;
  active!: number;
  critical!: number;
  casesPerOneMillion!: number;
  deathsPerOneMillion!: number;
  testsPerOneMillion!: number;
  updated!: number;
  tests!: number;
  continent!: string;
  population!: number;
  affectedCountries!: number;
}
