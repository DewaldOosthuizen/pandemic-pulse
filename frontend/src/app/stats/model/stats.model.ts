import { ContinentStats } from '../interface/continentStatsPayload';

export interface StatsData {
  loaded: boolean;
  result: Array<ContinentStats> | null;
  error?: string;
}
