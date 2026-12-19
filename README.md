# Four-series time chart

A reusable React component that renders four independent time series as an area, a spline, a straight line, and bars. The demo reproduces the supplied reference: shared hover, edge-aware tooltip placement, active-point markers, and separate value scales.

## Run locally

Requirements: Node.js `20.19.x` or `22.12+`.

```bash
npm ci
npm run dev
```

Vite prints the local URL. Open it in a browser to view the demo.

## Use the component

In another React project, install `echarts`, copy `src/chart/`, and import from the copied folder. The example below assumes the consuming file is under `src/`, next to `chart/`.

```bash
npm install echarts
```

```tsx
import { TimeSeriesChart, type FourSeries } from './chart';

const series: FourSeries = {
  area: {
    name: 'Cost',
    domain: [0, 75],
    fractionDigits: 2,
    data: [
      { time: '2026-06-10', value: 2.04 },
      { time: '2026-06-11', value: 25.85 },
    ],
  },
  spline: {
    name: 'ROI confirmed',
    domain: [0, 750],
    fractionDigits: 2,
    data: [
      { time: '2026-06-10', value: 610.78 },
      { time: '2026-06-11', value: 180.5 },
    ],
  },
  line: {
    name: 'Conversions',
    domain: [0, 120],
    fractionDigits: 0,
    data: [
      { time: '2026-06-10', value: 3 },
      { time: '2026-06-11', value: 30 },
    ],
  },
  bar: {
    name: 'CPA',
    domain: [0, 100],
    fractionDigits: 2,
    data: [
      { time: '2026-06-10', value: 0.68 },
      { time: '2026-06-11', value: 0.86 },
    ],
  },
};

export function Example() {
  return <TimeSeriesChart series={series} height={340} />;
}
```

Import the public API from `src/chart/index.ts` when copying the component into another project.

## Data contract

- `time` accepts `YYYY-MM-DD`, a timezone-qualified ISO datetime, or representable Unix milliseconds. Datetimes without `Z` or an explicit UTC offset are rejected.
- Series are sorted and joined by timestamp, never by array index.
- A later duplicate timestamp wins.
- `null` creates a visual gap and appears as `—` in the shared tooltip.
- `domain` is optional. Without it, each renderer gets its own calculated value range.
- `fractionDigits` is optional and is clamped to `0…20`; its default is `2`.
- `height` defaults to `340px`. A number is treated as pixels; a CSS length is also accepted.
- Date-only tooltip labels use `DD.MM.YYYY`; intraday timestamps also show UTC time.

## Checks

```bash
npm test
npm run build
```

The tests cover timestamp parsing (including years `0000…0099`), sorting, independent-series alignment, duplicate handling, invalid input, zero-valued bars, tooltip order, value formatting, and missing values.

The demo was also checked in a browser at `800×529` and `390px` wide for tooltip placement, hover synchronization, mouse leave, resize behavior, and horizontal overflow.

Append `?fixture=edge` to the local URL to open the uneven-data fixture used for the second browser check. It has unsorted and missing timestamps, a `null` gap, negative values, and unrelated value ranges.

## License

Original project material is licensed under [MITNC-1.0](LICENSE), a source-available license.
