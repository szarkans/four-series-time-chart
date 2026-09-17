import { SERIES_KINDS, type FourSeries, type SeriesKind } from './types';

export type NormalizedRow = {
  timestamp: number;
  values: Record<SeriesKind, number | null>;
};

export type NormalizedChartData = {
  rows: NormalizedRow[];
  domains: Record<SeriesKind, readonly [number, number]>;
  fractionDigits: Record<SeriesKind, number>;
};

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;

function isRepresentableDate(timestamp: number): boolean {
  return Number.isFinite(new Date(timestamp).getTime());
}

function validateCalendarParts(
  year: number,
  month: number,
  day: number,
  source: string,
): number {
  // Date.UTC treats years 0..99 as 1900..1999. setUTCFullYear preserves the
  // four-digit ISO year supplied by the caller, including 0000..0099.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new TypeError(`Invalid calendar date: ${source}`);
  }

  return date.getTime();
}

export function toTimestamp(time: string | number): number {
  if (typeof time === 'number') {
    if (!Number.isFinite(time) || !isRepresentableDate(time)) {
      throw new TypeError(
        'Numeric timestamps must be representable Unix milliseconds.',
      );
    }
    return time;
  }

  const dateOnly = DATE_ONLY.exec(time);
  if (dateOnly) {
    const [, yearText, monthText, dayText] = dateOnly;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const timestamp = validateCalendarParts(year, month, day, time);

    return timestamp;
  }

  const dateTime = ISO_DATETIME.exec(time);
  if (!dateTime) {
    throw new TypeError(
      `Invalid ISO datetime (an explicit Z or UTC offset is required): ${time}`,
    );
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, , zone] =
    dateTime;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText ?? 0);
  validateCalendarParts(year, month, day, time);

  if (hour > 23 || minute > 59 || second > 59) {
    throw new TypeError(`Invalid ISO datetime: ${time}`);
  }

  if (zone !== 'Z') {
    const [offsetHour, offsetMinute] = zone.slice(1).split(':').map(Number);
    if (offsetHour > 23 || offsetMinute > 59) {
      throw new TypeError(`Invalid ISO datetime offset: ${time}`);
    }
  }

  const timestamp = Date.parse(time);
  if (!Number.isFinite(timestamp) || !isRepresentableDate(timestamp)) {
    throw new TypeError(`Invalid ISO date or datetime: ${time}`);
  }
  return timestamp;
}

function validateValue(value: number | null, seriesName: string): void {
  if (value !== null && !Number.isFinite(value)) {
    throw new TypeError(`Series "${seriesName}" contains a non-finite value.`);
  }
}

function normalizeDigits(value: number | undefined): number {
  if (value === undefined) return 2;
  if (!Number.isFinite(value)) return 2;
  return Math.min(20, Math.max(0, Math.trunc(value)));
}

function autoDomain(values: readonly number[]): readonly [number, number] {
  if (values.length === 0) return [0, 1];

  let minimum = values[0];
  let maximum = values[0];
  for (let index = 1; index < values.length; index += 1) {
    minimum = Math.min(minimum, values[index]);
    maximum = Math.max(maximum, values[index]);
  }

  if (minimum === maximum) {
    if (minimum === 0) return [-1, 1];
    const padding = Math.abs(minimum) * 0.1 || 1;
    return minimum > 0
      ? [0, minimum + padding]
      : [minimum - padding, 0];
  }

  const padding = (maximum - minimum) * 0.08;
  return [minimum >= 0 ? 0 : minimum - padding, maximum + padding];
}

function normalizeDomain(
  domain: readonly [number, number] | undefined,
  values: readonly number[],
  seriesName: string,
): readonly [number, number] {
  if (!domain) return autoDomain(values);

  const [minimum, maximum] = domain;
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum >= maximum) {
    throw new TypeError(
      `Series "${seriesName}" must have a finite domain where min < max.`,
    );
  }

  return [minimum, maximum];
}

export function normalizeSeries(series: FourSeries): NormalizedChartData {
  const valuesByKind = {} as Record<SeriesKind, Map<number, number | null>>;
  const timestamps = new Set<number>();
  const domains = {} as Record<SeriesKind, readonly [number, number]>;
  const fractionDigits = {} as Record<SeriesKind, number>;

  for (const kind of SERIES_KINDS) {
    const input = series[kind];
    const values = new Map<number, number | null>();

    for (const point of input.data) {
      const timestamp = toTimestamp(point.time);
      validateValue(point.value, input.name);
      timestamps.add(timestamp);
      // A later duplicate is the most recent information supplied by the caller.
      values.set(timestamp, point.value);
    }

    valuesByKind[kind] = values;
    const numericValues = [...values.values()].filter(
      (value): value is number => value !== null,
    );
    domains[kind] = normalizeDomain(input.domain, numericValues, input.name);
    fractionDigits[kind] = normalizeDigits(input.fractionDigits);
  }

  const rows = [...timestamps]
    .sort((left, right) => left - right)
    .map((timestamp) => ({
      timestamp,
      values: {
        area: valuesByKind.area.get(timestamp) ?? null,
        bar: valuesByKind.bar.get(timestamp) ?? null,
        spline: valuesByKind.spline.get(timestamp) ?? null,
        line: valuesByKind.line.get(timestamp) ?? null,
      },
    }));

  return { rows, domains, fractionDigits };
}
