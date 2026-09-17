import type { FourSeries } from './chart';

export const demoSeries: FourSeries = {
  area: {
    name: 'Cost',
    fractionDigits: 2,
    domain: [0, 75],
    data: [
      { time: '2026-06-10', value: 2.04 },
      { time: '2026-06-11', value: 25.85 },
      { time: '2026-06-12', value: 44.36 },
      { time: '2026-06-13', value: 55.65 },
      { time: '2026-06-14', value: 63.75 },
    ],
  },
  spline: {
    name: 'ROI confirmed',
    fractionDigits: 2,
    domain: [0, 750],
    data: [
      { time: '2026-06-10', value: 610.78 },
      { time: '2026-06-11', value: 180.5 },
      { time: '2026-06-12', value: 161.47 },
      { time: '2026-06-13', value: 56.33 },
      { time: '2026-06-14', value: 357.25 },
    ],
  },
  line: {
    name: 'Conversions',
    fractionDigits: 0,
    domain: [0, 120],
    data: [
      { time: '2026-06-10', value: 3 },
      { time: '2026-06-11', value: 30 },
      { time: '2026-06-12', value: 36 },
      { time: '2026-06-13', value: 70 },
      { time: '2026-06-14', value: 90 },
    ],
  },
  bar: {
    name: 'CPA',
    fractionDigits: 2,
    domain: [0, 100],
    data: [
      { time: '2026-06-10', value: 0.68 },
      { time: '2026-06-11', value: 0.86 },
      { time: '2026-06-12', value: 1.23 },
      { time: '2026-06-13', value: 0.79 },
      { time: '2026-06-14', value: 0.71 },
    ],
  },
};

/** A deliberately uneven fixture used to verify that the chart is not tied to the demo. */
export const edgeCaseSeries: FourSeries = {
  area: {
    name: 'Area sample',
    fractionDigits: 1,
    data: [
      { time: '2026-01-05', value: 120 },
      { time: '2026-01-01', value: 40 },
      { time: '2026-01-03', value: null },
      { time: '2026-01-04', value: 80 },
    ],
  },
  spline: {
    name: 'Spline sample',
    fractionDigits: 1,
    data: [
      { time: '2026-01-01', value: -12 },
      { time: '2026-01-02', value: 5 },
      { time: '2026-01-04', value: 42 },
      { time: '2026-01-05', value: 10 },
    ],
  },
  line: {
    name: 'Line sample',
    fractionDigits: 0,
    data: [
      { time: '2026-01-01', value: 1000 },
      { time: '2026-01-03', value: 900 },
      { time: '2026-01-05', value: 1300 },
    ],
  },
  bar: {
    name: 'Bar sample',
    fractionDigits: 0,
    data: [
      { time: '2026-01-02', value: 0 },
      { time: '2026-01-04', value: 9 },
    ],
  },
};
