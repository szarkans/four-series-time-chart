import { TimeSeriesChart } from './chart';
import { demoSeries, edgeCaseSeries } from './demoData';

export function App() {
  const fixture = new URLSearchParams(window.location.search).get('fixture');
  const series = fixture === 'edge' ? edgeCaseSeries : demoSeries;

  return (
    <main className="demo-shell">
      <h1 className="visually-hidden">Four-series time chart</h1>
      <TimeSeriesChart
        ariaLabel="Four independent metrics over time"
        className="demo-chart"
        height="clamp(300px, 64vw, 340px)"
        series={series}
      />
    </main>
  );
}
