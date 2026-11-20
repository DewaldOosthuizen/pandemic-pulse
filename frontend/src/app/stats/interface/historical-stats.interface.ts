export interface HistoricalTimeline {
  cases: Record<string, number>;
  deaths: Record<string, number>;
  recovered: Record<string, number>;
}

export interface HistoricalStats {
  country: string | null;
  timeline?: HistoricalTimeline;
}
