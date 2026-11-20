import { Injectable } from '@angular/core';
import { Chart, ChartDataset, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

Chart.defaults.color = '#f8fafc';
Chart.defaults.borderColor = 'rgba(255,255,255,0.1)';
Chart.defaults.plugins.legend.labels.usePointStyle = false;
Chart.defaults.plugins.legend.labels.padding = 16;

@Injectable({ providedIn: 'root' })
export class StatsChartService {
  private getCssVar(name: string): string {
    if (!document.body) return '#f8fafc';
    const v = getComputedStyle(document.body).getPropertyValue(name).trim();
    return v || '#f8fafc';
  }

  drawLineBarRadarGraph(
    view: ChartType,
    chart: Chart | null,
    canvas: HTMLCanvasElement | null,
    ctx: CanvasRenderingContext2D | null,
    headings: string[],
    data: ChartDataset[],
    label: string,
  ): Chart | null {
    if (chart) { chart.clear(); chart.destroy(); }
    if (!ctx || !canvas) return null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const axisColor = this.getCssVar('--color-chart-axis');
    const gridColor = this.getCssVar('--color-chart-grid');

    const newChart = new Chart(ctx, {
      type: view,
      data: {
        labels: headings,
        datasets: data.map(ds => ({
          ...ds,
          borderColor: (ds.borderColor as string) || axisColor,
          backgroundColor: (ds.backgroundColor as string) || axisColor,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: axisColor, font: { size: 11 } } },
          title: {
            display: !!label,
            text: label,
            color: axisColor,
            font: { size: 13, weight: 'bold' as const },
          },
        },
        scales: {
          x: {
            ticks: { color: axisColor, font: { size: 10 } },
            grid: { color: gridColor },
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            ticks: { color: axisColor, font: { size: 10 } },
            grid: { color: gridColor },
          },
        },
      },
    });
    newChart.update();
    return newChart;
  }

  drawPieGraph(
    view: ChartType,
    chart: Chart | null,
    canvas: HTMLCanvasElement | null,
    ctx: CanvasRenderingContext2D | null,
    headings: string[],
    data: number[],
    colors: string[],
    label: string,
  ): Chart | null {
    if (chart) { chart.clear(); chart.destroy(); }
    if (!ctx || !canvas) return null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const axisColor = this.getCssVar('--color-chart-axis');

    const newChart = new Chart(ctx, {
      type: view,
      data: {
        labels: headings,
        datasets: [{
          data,
          backgroundColor: colors,
          borderColor: axisColor,
          borderWidth: 1,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: axisColor, font: { size: 11 } } },
          title: {
            display: !!label,
            text: label,
            color: axisColor,
            font: { size: 13, weight: 'bold' as const },
          },
        },
      },
    });
    newChart.update();
    return newChart;
  }

  convertHexToRgbOpacity(hex: string, opacity: number): string {
    const n = hex.replace('#', '');
    const r = parseInt(n.substring(0, 2), 16);
    const g = parseInt(n.substring(2, 4), 16);
    const b = parseInt(n.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${opacity / 100})`;
  }

  setGlobalGraphFontColor(color: string): void {
    Chart.defaults.color = color;
    Chart.defaults.borderColor = color;
  }
}
