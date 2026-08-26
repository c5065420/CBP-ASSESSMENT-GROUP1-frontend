import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";
import annotationPlugin from "chartjs-plugin-annotation";
import type { SensorReading } from "../../api/types";
import type { ChartOptions, ScriptableLineSegmentContext } from "chart.js";
import { hhmm } from "./chartUtils";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  annotationPlugin,
);

const MONO = '"Roboto Mono", ui-monospace, Menlo, monospace';
const FAINT = "#8CA0A9";

interface TemperatureBandChartProps {
  /** Real readings, oldest first. Only the most recent 40 are plotted. */
  readings: SensorReading[];
  band: { min: number; max: number };
  height?: number;
}

/**
 * TemperatureBandChart — plots real SensorReading temperatures against the
 * configured safe band. In-band points/segments are steel; anything outside
 * the band (a live breach) is coloured crit.
 */
export default function TemperatureBandChart({
  readings,
  band,
  height = 220,
}: TemperatureBandChartProps) {
  const series = useMemo(() => readings.slice(-40), [readings]);
  const values = series.map((r) => r.temperature);
  const labels = series.map((r) => hhmm(r.recorded_at));

  const current = values[values.length - 1];
  const inBand = (v: number) => v <= band.max && v >= band.min;
  const currentBad = current !== undefined && !inBand(current);

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { title: () => "" } },
      annotation: {
        annotations: {
          bandBox: {
            type: "box",
            yMin: band.min,
            yMax: band.max,
            backgroundColor: "#DCEFE9",
            borderWidth: 0,
          },
          lineMax: {
            type: "line",
            yMin: band.max,
            yMax: band.max,
            borderColor: "#0E7C66",
            borderWidth: 1.5,
            borderDash: [5, 4],
          },
          lineMin: {
            type: "line",
            yMin: band.min,
            yMax: band.min,
            borderColor: "#0E7C66",
            borderWidth: 1.5,
            borderDash: [5, 4],
          },
          labelMax: {
            type: "label",
            xValue: Math.max(series.length - 1, 0),
            yValue: band.max,
            content: [`MAX ${band.max.toFixed(1)} °C`],
            position: "start",
            color: "#0E7C66",
            font: { family: MONO, size: 9.5, weight: "bold" },
            yAdjust: -4,
          },
          labelMin: {
            type: "label",
            xValue: Math.max(series.length - 1, 0),
            yValue: band.min,
            content: [`MIN ${band.min.toFixed(1)} °C`],
            position: "start",
            color: "#0E7C66",
            font: { family: MONO, size: 9.5, weight: "bold" },
            yAdjust: 10,
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: FAINT,
          font: { family: MONO, size: 9.5 },
          maxTicksLimit: 4,
        },
      },
      y: {
        grace: "4",
        grid: { color: "#DDE4E7" },
        ticks: {
          color: FAINT,
          font: { family: MONO, size: 9.5 },
          maxTicksLimit: 8,
        },
      },
    },
  };

  const data = {
    labels,
    datasets: [
      {
        data: values,
        borderWidth: 2.2,
        borderColor: "#2E7FA8",
        segment: {
          borderColor: (ctx: ScriptableLineSegmentContext) => {
            const aBad = !inBand(ctx.p0.parsed.y ?? 0);
            const bBad = !inBand(ctx.p1.parsed.y ?? 0);
            return aBad || bBad ? "#B3261E" : "#2E7FA8";
          },
        },
        pointRadius: values.map((v) => (inBand(v) ? 0 : 3.5)),
        pointHoverRadius: 4,
        pointBackgroundColor: values.map((v) => (inBand(v) ? "#2E7FA8" : "#B3261E")),
        pointBorderColor: values.map(() => "transparent"),
        tension: 0,
        fill: false,
      },
    ],
  };

  const ariaLabel =
    current === undefined
      ? "No temperature readings yet."
      : `Temperature against a ${band.min} to ${band.max} degree band. Currently ${current.toFixed(1)} degrees, ${currentBad ? "outside" : "inside"} the band.`;

  return (
    <div role="img" aria-label={ariaLabel} className="w-full" style={{ height }}>
      <Line data={data} options={options} />
    </div>
  );
}
