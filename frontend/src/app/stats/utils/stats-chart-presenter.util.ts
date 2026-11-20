import { ChartDataset, ChartType } from 'chart.js';

import { ContinentStats } from '../interface/continentStatsPayload';
import { HistoricalStats } from '../interface/historical-stats.interface';
import { HistoricalStatsRow } from '../interface/historical-stats-row.interface';
import { Stats } from '../interface/statsPayload';

const COUNTRY_CHART_COLORS = ['#0B7A7A', '#0B437A', '#2dd36f', '#eb445a'];
const GLOBAL_CHART_COLORS = ['#0B7A7A', '#2dd36f', '#eb445a'];

export interface HistoricalStatsPresentation {
  headings: string[];
  datasets: ChartDataset[];
  rows: HistoricalStatsRow[];
  title: string;
}

export interface PieChartPresentation {
  headings: string[];
  data: number[];
  colors: string[];
  title: string;
}

export interface ContinentStatsPresentation {
  headings: string[];
  datasets: ChartDataset[];
  title: string;
}

export function buildHistoricalStatsPresentation(
  historicalData: HistoricalStats | null,
  expandedElement: Stats | null,
  historicalStatsChartType: ChartType,
  toRgba: (hex: string, opacity: number) => string,
  formatCurrentDate: (value: number) => string,
): HistoricalStatsPresentation {
  const headings: string[] = [];
  const cases: number[] = [];
  const deaths: number[] = [];
  const recovered: number[] = [];
  const active: number[] = [];
  const rows: HistoricalStatsRow[] = [];

  if (historicalData?.timeline) {
    Object.keys(historicalData.timeline.cases).forEach((key) => {
      const totalCases = historicalData.timeline?.cases[key] ?? 0;
      const totalDeaths = historicalData.timeline?.deaths[key] ?? 0;
      const totalRecovered = historicalData.timeline?.recovered[key] ?? 0;

      if (totalCases > 0) {
        const totalActive = totalCases - totalDeaths - totalRecovered;
        headings.push(key);
        cases.push(totalCases);
        active.push(totalActive);
        deaths.push(totalDeaths);
        recovered.push(totalRecovered);
        rows.push({
          timeline: key,
          totalCases,
          totalActive,
          totalDeaths,
          totalRecovered,
        });
      }
    });
  }

  if (expandedElement) {
    const formattedDate = formatCurrentDate(expandedElement.updated);
    headings.push(formattedDate);
    cases.push(expandedElement.cases);
    active.push(expandedElement.active);
    deaths.push(expandedElement.deaths);
    recovered.push(expandedElement.recovered);
    rows.push({
      timeline: formattedDate,
      totalCases: expandedElement.cases,
      totalActive: expandedElement.active,
      totalDeaths: expandedElement.deaths,
      totalRecovered: expandedElement.recovered,
    });
  }

  const backgroundColors = COUNTRY_CHART_COLORS.map((color) =>
    toRgba(color, 20),
  );

  return {
    headings,
    datasets: [
      buildSeries(
        'Cases',
        cases,
        COUNTRY_CHART_COLORS[0],
        backgroundColors[0],
        historicalStatsChartType,
      ),
      buildSeries(
        'Active',
        active,
        COUNTRY_CHART_COLORS[1],
        backgroundColors[1],
        historicalStatsChartType,
      ),
      buildSeries(
        'Recovered',
        recovered,
        COUNTRY_CHART_COLORS[2],
        backgroundColors[2],
        historicalStatsChartType,
      ),
      buildSeries(
        'Deaths',
        deaths,
        COUNTRY_CHART_COLORS[3],
        backgroundColors[3],
        historicalStatsChartType,
      ),
    ],
    rows,
    title: 'Total cases',
  };
}

export function buildGlobalStatsPresentation(
  stats: Stats | null,
  toRgba: (hex: string, opacity: number) => string,
): PieChartPresentation {
  return {
    headings: ['Active', 'Recovered', 'Deaths'],
    data: stats
      ? [Number(stats.active), Number(stats.recovered), Number(stats.deaths)]
      : [],
    colors: GLOBAL_CHART_COLORS.map((color) => toRgba(color, 70)),
    title: 'World wide stats',
  };
}

export function buildContinentStatsPresentation(
  continentResults: ContinentStats[] | null,
  continentStatsChartType: ChartType,
  toRgba: (hex: string, opacity: number) => string,
): ContinentStatsPresentation {
  const results = continentResults ?? [];
  const headings = results.map((value) => value.continent);
  const structuredData = results.map((value) => ({
    totalCases: Number(value.cases),
    totalActive: Number(value.active),
    totalDeaths: Number(value.deaths),
    totalRecovered: Number(value.recovered),
  }));
  const backgroundColors = COUNTRY_CHART_COLORS.map((color) =>
    toRgba(color, 20),
  );

  return {
    headings,
    datasets: [
      buildSeries(
        'Cases',
        structuredData.map((value) => value.totalCases),
        COUNTRY_CHART_COLORS[0],
        backgroundColors[0],
        continentStatsChartType,
      ),
      buildSeries(
        'Active',
        structuredData.map((value) => value.totalActive),
        COUNTRY_CHART_COLORS[1],
        backgroundColors[1],
        continentStatsChartType,
      ),
      buildSeries(
        'Recovered',
        structuredData.map((value) => value.totalRecovered),
        COUNTRY_CHART_COLORS[2],
        backgroundColors[2],
        continentStatsChartType,
      ),
      buildSeries(
        'Deaths',
        structuredData.map((value) => value.totalDeaths),
        COUNTRY_CHART_COLORS[3],
        backgroundColors[3],
        continentStatsChartType,
      ),
    ],
    title: 'Grouped by continent',
  };
}

function buildSeries(
  label: string,
  data: number[],
  color: string,
  backgroundColor: string,
  chartType: ChartType,
): ChartDataset {
  return {
    data,
    label,
    borderColor: chartType === 'bar' ? backgroundColor : color,
    backgroundColor: chartType === 'bar' ? color : backgroundColor,
  };
}
