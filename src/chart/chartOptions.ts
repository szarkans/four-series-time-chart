import type { EChartsOption } from 'echarts';
import type { BarSeriesOption, LineSeriesOption } from 'echarts/charts';
import type { FourSeries, SeriesKind } from './types';
import { normalizeSeries, type NormalizedRow } from './normalizeSeries';

type ChartSeriesOption = BarSeriesOption | LineSeriesOption;

type TooltipParam = {
  axisValue?: number | string;
  data?: unknown;
};

export const SERIES_COLORS: Record<SeriesKind, string> = {
  area: '#fff691',
  bar: '#3770fe',
  spline: '#0c8400',
  line: '#b500fe',
};

const TOOLTIP_DOT_COLORS: Record<SeriesKind, string> = {
  ...SERIES_COLORS,
  spline: '#3cc101',
};

const SERIES_HALOS: Record<SeriesKind, string> = {
  area: 'rgba(255, 224, 87, 0.62)',
  bar: 'rgba(54, 112, 252, 0.48)',
  spline: 'rgba(17, 134, 3, 0.48)',
  line: 'rgba(182, 1, 252, 0.48)',
};

const TOOLTIP_ORDER: readonly SeriesKind[] = ['area', 'bar', 'spline', 'line'];

const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const timeFormatter = new Intl.DateTimeFormat('de-DE', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

function formatTimestamp(timestamp: number): string {
  const date = dateFormatter.format(timestamp);
  return timestamp % 86_400_000 === 0
    ? date
    : `${date}, ${timeFormatter.format(timestamp)} UTC`;
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#039;',
        '"': '&quot;',
      })[character]!,
  );
}

function formatValue(value: number | null, fractionDigits: number): string {
  if (value === null) return '—';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    useGrouping: false,
  });
}

function timestampFromTooltip(params: TooltipParam | TooltipParam[]): number | null {
  const first = Array.isArray(params) ? params[0] : params;
  if (!first) return null;

  if (typeof first.axisValue === 'number') return first.axisValue;
  if (typeof first.axisValue === 'string') {
    const parsed = Number(first.axisValue);
    if (Number.isFinite(parsed)) return parsed;
  }

  if (Array.isArray(first.data) && typeof first.data[0] === 'number') {
    return first.data[0];
  }

  return null;
}

export function buildTooltipHtml(
  row: NormalizedRow,
  series: FourSeries,
  fractionDigits: Record<SeriesKind, number>,
): string {
  const entries = TOOLTIP_ORDER.map((kind) => {
    const value = formatValue(row.values[kind], fractionDigits[kind]);
    return `<div class="chart-tooltip__row"><span class="chart-tooltip__dot" style="--series-color:${TOOLTIP_DOT_COLORS[kind]}"></span><span>${escapeHtml(series[kind].name)}: <strong>${value}</strong></span></div>`;
  }).join('');

  return `<div class="chart-tooltip" data-chart-tooltip><div class="chart-tooltip__date">${formatTimestamp(row.timestamp)}</div>${entries}</div>`;
}

function lineSeriesBase(
  kind: 'area' | 'spline' | 'line',
  name: string,
  data: Array<[number, number | null]>,
  yAxisIndex: number,
): LineSeriesOption {
  const color = SERIES_COLORS[kind];
  const persistentSymbols = kind === 'line';

  return {
    id: kind,
    name,
    type: 'line',
    yAxisIndex,
    data,
    connectNulls: false,
    showSymbol: true,
    symbol: persistentSymbols ? 'rect' : 'circle',
    symbolSize: persistentSymbols ? 12 : 9,
    smooth: kind === 'spline' ? 0.55 : kind === 'area' ? 0.3 : false,
    lineStyle: {
      color,
      width: kind === 'spline' ? 7 : 3,
    },
    itemStyle: persistentSymbols
      ? { color, borderColor: color, borderWidth: 1, opacity: 1 }
      : { color, borderColor: color, borderWidth: 2, opacity: 0 },
    emphasis: {
      scale: 1.2,
      itemStyle: {
        color,
        borderColor: persistentSymbols ? '#ffffff' : SERIES_HALOS[kind],
        borderWidth: persistentSymbols ? 2 : 28,
        opacity: 1,
        shadowBlur: persistentSymbols ? 20 : 0,
        shadowColor: SERIES_HALOS[kind],
      },
    },
    animationDuration: 420,
    animationEasing: 'cubicOut',
    z: kind === 'area' ? 1 : kind === 'spline' ? 4 : 5,
  };
}

export function buildChartOption(series: FourSeries): EChartsOption {
  const normalized = normalizeSeries(series);
  const rowByTimestamp = new Map(
    normalized.rows.map((row) => [row.timestamp, row] as const),
  );
  const dataFor = (kind: SeriesKind): Array<[number, number | null]> =>
    normalized.rows.map((row) => [row.timestamp, row.values[kind]]);

  const area = lineSeriesBase('area', series.area.name, dataFor('area'), 0);
  area.areaStyle = {
    color: '#fff0bf',
    opacity: 1,
  };
  area.emphasis = {
    ...area.emphasis,
    areaStyle: {
      color: '#fcecbb',
      opacity: 1,
    },
  };

  const spline = lineSeriesBase(
    'spline',
    series.spline.name,
    dataFor('spline'),
    2,
  );
  const line = lineSeriesBase('line', series.line.name, dataFor('line'), 3);

  const bar: BarSeriesOption = {
    id: 'bar',
    name: series.bar.name,
    type: 'bar',
    yAxisIndex: 1,
    data: dataFor('bar'),
    barWidth: 32,
    barMinHeight: 3,
    itemStyle: {
      color: SERIES_COLORS.bar,
      borderRadius: [6, 6, 0, 0],
    },
    emphasis: {
      itemStyle: {
        color: SERIES_COLORS.bar,
        borderColor: '#ffffff',
        borderWidth: 2,
        shadowColor: 'rgba(54, 112, 252, 0.28)',
        shadowBlur: 10,
      },
    },
    animationDuration: 420,
    animationEasing: 'cubicOut',
    z: 3,
  };

  const chartSeries: ChartSeriesOption[] = [area, bar, spline, line];

  return {
    animation: true,
    backgroundColor: 'transparent',
    aria: {
      enabled: true,
      decal: { show: false },
    },
    grid: {
      show: true,
      left: '14%',
      right: '12%',
      top: 17,
      bottom: 28,
      containLabel: false,
      borderColor: '#cdcccc',
      borderWidth: 1,
      backgroundColor: 'transparent',
    },
    xAxis: {
      type: 'time',
      boundaryGap: ['0%', '0%'],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { show: false },
      axisPointer: {
        show: true,
        type: 'line',
        snap: true,
        lineStyle: { opacity: 0 },
        label: { show: false },
      },
    },
    yAxis: TOOLTIP_ORDER.map((kind) => ({
      type: 'value' as const,
      min: normalized.domains[kind][0],
      max: normalized.domains[kind][1],
      show: false,
      scale: true,
      splitLine: { show: false },
    })),
    tooltip: {
      trigger: 'axis',
      triggerOn: 'mousemove|click|mousewheel',
      confine: true,
      enterable: false,
      transitionDuration: 0.08,
      backgroundColor: '#ffffff',
      borderColor: '#9a9a9a',
      borderWidth: 1,
      padding: 0,
      extraCssText:
        'border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,.42);',
      axisPointer: {
        type: 'line',
        lineStyle: { opacity: 0 },
      },
      formatter: (params) => {
        const timestamp = timestampFromTooltip(params as TooltipParam | TooltipParam[]);
        if (timestamp === null) return '';
        const row = rowByTimestamp.get(timestamp);
        return row
          ? buildTooltipHtml(row, series, normalized.fractionDigits)
          : '';
      },
      position: (point, _params, _element, _rect, size) => {
        const gap = 14;
        const [cursorX, cursorY] = point;
        const [contentWidth, contentHeight] = size.contentSize;
        const [viewWidth, viewHeight] = size.viewSize;
        let left = cursorX + gap;
        let top = cursorY - contentHeight / 2;

        if (left + contentWidth > viewWidth - 8) {
          left = cursorX - contentWidth - gap;
        }

        left = Math.max(8, Math.min(left, viewWidth - contentWidth - 8));
        top = Math.max(8, Math.min(top, viewHeight - contentHeight - 8));
        return [left, top];
      },
    },
    series: chartSeries,
  };
}
