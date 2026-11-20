import { ContinentStats } from '../interface/continentStatsPayload';
import { Stats } from '../interface/statsPayload';

export function sortCountryStats(stats: Stats[]): Stats[] {
  return [...stats]
    .map((entry) => ({
      ...entry,
      countryInfo:
        entry.country === 'World'
          ? { ...entry.countryInfo, iso2: 'ALL' }
          : entry.countryInfo,
    }))
    .sort((left, right) => left.country.localeCompare(right.country));
}

export function sortContinentStats(stats: ContinentStats[]): ContinentStats[] {
  return [...stats].sort((left, right) =>
    left.continent.localeCompare(right.continent),
  );
}
