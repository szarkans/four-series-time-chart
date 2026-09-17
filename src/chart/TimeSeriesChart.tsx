import { useEffect, useMemo, useRef } from 'react';
import type { EChartsType } from 'echarts/core';
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  AriaComponent,
  GridComponent,
  TooltipComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { buildChartOption } from './chartOptions';
import { normalizeSeries } from './normalizeSeries';
import type { TimeSeriesChartProps } from './types';
import './timeSeriesChart.css';

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  AriaComponent,
  SVGRenderer,
]);

export function TimeSeriesChart({
  series,
  height = 340,
  className,
  ariaLabel = 'Four-series time chart',
}: TimeSeriesChartProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const option = useMemo(() => buildChartOption(series), [series]);
  const hasData = useMemo(() => normalizeSeries(series).rows.length > 0, [series]);

  useEffect(() => {
    if (!rootRef.current) return;

    const chart = echarts.init(rootRef.current, undefined, { renderer: 'svg' });
    chartRef.current = chart;
    const resizeObserver = new ResizeObserver(() => chart.resize());
    resizeObserver.observe(rootRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (hasData) {
      chart.setOption(option, { notMerge: true, lazyUpdate: false });
    } else {
      chart.clear();
    }
  }, [hasData, option]);

  const classes = ['time-series-chart', className].filter(Boolean).join(' ');
  const resolvedHeight = typeof height === 'number' ? `${height}px` : height;

  return (
    <section
      aria-label={ariaLabel}
      className={classes}
      data-testid="time-series-chart"
      style={{ height: resolvedHeight }}
    >
      <div
        aria-hidden={!hasData}
        className="time-series-chart__canvas"
        ref={rootRef}
      />
      {!hasData && <p className="time-series-chart__empty">No data</p>}
    </section>
  );
}
