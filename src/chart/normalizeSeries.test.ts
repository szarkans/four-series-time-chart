import { describe, expect, it } from 'vitest';
import type { FourSeries } from './types';
import { normalizeSeries, toTimestamp } from './normalizeSeries';
import { buildChartOption, buildTooltipHtml } from './chartOptions';

function makeSeries(overrides?: Partial<FourSeries>): FourSeries {
  const base: FourSeries = {
    area: { name: 'Cost', data: [] },
    bar: { name: 'CPA', data: [] },
    spline: { name: 'ROI confirmed', data: [] },
    line: { name: 'Conversions', data: [] },
  };
  return { ...base, ...overrides };
}

describe('normalizeSeries', () => {
  it('sorts and joins independent series by timestamp', () => {
    const normalized = normalizeSeries(
      makeSeries({
        area: {
          name: 'Cost',
          data: [
            { time: '2026-06-12', value: 44.36 },
            { time: '2026-06-10', value: 2.04 },
          ],
        },
        line: {
          name: 'Conversions',
          data: [{ time: '2026-06-11', value: 30 }],
        },
      }),
    );

    expect(normalized.rows.map((row) => row.timestamp)).toEqual([
      toTimestamp('2026-06-10'),
      toTimestamp('2026-06-11'),
      toTimestamp('2026-06-12'),
    ]);
    expect(normalized.rows[1].values).toEqual({
      area: null,
      bar: null,
      spline: null,
      line: 30,
    });
  });

  it('uses the last value for a duplicate timestamp without mutating input', () => {
    const points = [
      { time: '2026-06-10', value: 1 },
      { time: '2026-06-10', value: 2 },
    ] as const;
    const normalized = normalizeSeries(
      makeSeries({ area: { name: 'Cost', data: points } }),
    );

    expect(normalized.rows[0].values.area).toBe(2);
    expect(points[0].value).toBe(1);
  });

  it('rejects invalid dates and invalid domains', () => {
    expect(() => toTimestamp('2026-02-30')).toThrow('Invalid calendar date');
    expect(() => toTimestamp('2026-02-30T00:00:00Z')).toThrow(
      'Invalid calendar date',
    );
    expect(() => toTimestamp('2026-06-10T00:00:00')).toThrow(
      'explicit Z or UTC offset',
    );
    expect(() => toTimestamp(Number.MAX_VALUE)).toThrow(
      'representable Unix milliseconds',
    );
    expect(() =>
      normalizeSeries(
        makeSeries({
          bar: { name: 'CPA', domain: [10, 1], data: [] },
        }),
      ),
    ).toThrow('min < max');
  });

  it('accepts timezone-qualified datetimes', () => {
    expect(toTimestamp('2026-06-10T12:30:00+03:00')).toBe(
      Date.parse('2026-06-10T12:30:00+03:00'),
    );
  });

  it('preserves ISO years from 0000 through 0099', () => {
    for (let year = 0; year <= 99; year += 1) {
      const yyyy = String(year).padStart(4, '0');
      expect(toTimestamp(`${yyyy}-03-01`)).toBe(
        Date.parse(`${yyyy}-03-01T00:00:00Z`),
      );
      expect(toTimestamp(`${yyyy}-03-01T12:34:56+03:00`)).toBe(
        Date.parse(`${yyyy}-03-01T12:34:56+03:00`),
      );
    }

    expect(toTimestamp('0000-02-29')).toBe(Date.parse('0000-02-29T00:00:00Z'));
    expect(() => toTimestamp('0000-02-30')).toThrow('Invalid calendar date');
    expect(() => toTimestamp('0001-02-29')).toThrow('Invalid calendar date');
    expect(() => toTimestamp('0099-02-29T00:00:00Z')).toThrow(
      'Invalid calendar date',
    );
  });
});

describe('buildChartOption', () => {
  it('does not turn zero bar values into visible minimum-height bars', () => {
    const option = buildChartOption(
      makeSeries({
        bar: {
          name: 'CPA',
          domain: [0, 100],
          data: [{ time: '2026-06-10', value: 0 }],
        },
      }),
    );
    const chartSeries = option.series as Array<{
      id?: string;
      data?: unknown;
      barMinHeight?: number;
    }>;
    const bar = chartSeries.find((item) => item.id === 'bar');

    expect(bar).toBeDefined();
    expect(bar?.data).toEqual([[toTimestamp('2026-06-10'), 0]]);
    expect(bar?.barMinHeight ?? 0).toBe(0);
  });
});

describe('buildTooltipHtml', () => {
  it('always renders four rows in the reference order and formats gaps', () => {
    const series = makeSeries();
    const normalized = normalizeSeries(
      makeSeries({
        area: {
          name: 'Cost',
          fractionDigits: 2,
          data: [{ time: '2026-06-10', value: 2.04 }],
        },
        line: {
          name: 'Conversions',
          fractionDigits: 0,
          data: [{ time: '2026-06-10', value: 3 }],
        },
      }),
    );
    const html = buildTooltipHtml(
      normalized.rows[0],
      { ...series, area: { ...series.area, name: '<Cost>' } },
      normalized.fractionDigits,
    );

    expect(html).toContain('10.06.2026');
    expect(html).toContain('&lt;Cost&gt;: <strong>2.04</strong>');
    expect(html).toContain('CPA: <strong>—</strong>');
    expect(html.indexOf('&lt;Cost&gt;')).toBeLessThan(html.indexOf('CPA'));
    expect(html.indexOf('CPA')).toBeLessThan(html.indexOf('ROI confirmed'));
    expect(html.indexOf('ROI confirmed')).toBeLessThan(
      html.indexOf('Conversions'),
    );
  });
});
