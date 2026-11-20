export interface ContinentStats {
  updated: number;
  continent: string;
  cases: number;
  todayCases: number;
  deaths: number;
  todayDeaths: number;
  todayRecovered: number;
  recovered: number;
  active: number;
  critical: number;
  population: number;
  countries: Array<string>;
}
