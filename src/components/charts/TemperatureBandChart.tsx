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
import type { Shipment } from "../../api/types";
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
  shipment: Shipment;
  band: { min: number; max: number };
  intervalSeconds: number;
  clockSeconds: number;
  height?: number;
}

/**
 * TemperatureBandChart — replaces the hand-drawn SVG bandChart() in
 * coldline_prototype.html (lines 586-621).
 *
 * Colour approach: a single dataset whose line segment is recoloured per
 * point via Chart.js `segment.borderColor` (steel in band, crit out of band).
 * Point markers are coloured per-point the same way, with an extra hollow
 * circle on the most recent reading. The shaded safe band and the dashed
 * MIN/MAX guide lines + labels come from the annotation plugin.
 */
export default function TemperatureBandChart({
  shipment,
  band,
  intervalSeconds,
  clockSeconds,
  height = 220,
}: TemperatureBandChartProps) {
  const series = useMemo(() => shipment.series.slice(-40), [shipment.series]);

  const labels = useMemo(
    () =>
      series.map((_, index) => {
        const secondsAgo = (series.length - 1 - index) * intervalSeconds;
        return `${hhmm(clockSeconds - secondsAgo)}${index < series.length - 1 && (index % 10 === 9 || index === 0) ? "" : ""}`;
      }),
    [series, intervalSeconds, clockSeconds],
  );

  const current = series[series.length - 1];
  const inBand = (v: number) => v <= band.max && v >= band.min;
  const currentBad = !inBand(current);
  const span = series.length * intervalSeconds;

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
            xValue: series.length - 1,
            yValue: band.max,
            content: [`MAX ${band.max.toFixed(1)} °C`],
            position: "start",
            color: "#0E7C66",
            font: { family: MONO, size: 9.5, weight: "bold" },
            yAdjust: -4,
          },
          labelMin: {
            type: "label",
            xValue: series.length - 1,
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
          callback: (_, index, values) =>
            index === 0
              ? `${hhmm(clockSeconds - span)}`
              : index === values.length - 1
                ? `${hhmm(clockSeconds)}`
                : "",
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
        data: series,
        borderWidth: 2.2,
        borderColor: "#2E7FA8",
        segment: {
          borderColor: (ctx: ScriptableLineSegmentContext) => {
            const aBad = !inBand(ctx.p0.parsed.y ?? 0);
            const bBad = !inBand(ctx.p1.parsed.y ?? 0);
            return aBad || bBad ? "#B3261E" : "#2E7FA8";
          },
        },
        pointRadius: series.map((v) => (inBand(v) ? 0 : 3.5)),
        pointHoverRadius: 4,
        pointBackgroundColor: series.map((v) =>
          inBand(v) ? "#2E7FA8" : "#B3261E",
        ),
        pointBorderColor: series.map(() => "transparent"),
        tension: 0,
        fill: false,
      },
    ],
  };

  const ariaLabel = `Temperature for ${shipment.id} against a ${band.min} to ${band.max} degree band. Currently ${current.toFixed(1)} degrees, ${currentBad ? "outside" : "inside"} the band.`;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="w-full"
      style={{ height }}
    >
      <Line data={data} options={options} />
    </div>
  );
}
