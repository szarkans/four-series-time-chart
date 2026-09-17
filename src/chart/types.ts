export const SERIES_KINDS = ['area', 'bar', 'spline', 'line'] as const;

export type SeriesKind = (typeof SERIES_KINDS)[number];

export type TimePoint = {
  /** ISO date or timezone-qualified ISO datetime, or Unix milliseconds. */
  time: string | number;
  value: number | null;
};

export type SeriesInput = {
  name: string;
  data: readonly TimePoint[];
  domain?: readonly [number, number];
  fractionDigits?: number;
};

export type FourSeries = Record<SeriesKind, SeriesInput>;

export type TimeSeriesChartProps = {
  series: FourSeries;
  height?: number | string;
  className?: string;
  ariaLabel?: string;
};
