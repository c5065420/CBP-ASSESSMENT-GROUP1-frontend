import { useGetReadingsQuery, useGetThresholdsQuery } from "../../api/coldlineApi";
import Card from "../../components/ui/Card";
import Kpi from "../../components/ui/Kpi";
import EmptyState from "../../components/ui/EmptyState";
import TemperatureBandChart from "../../components/charts/TemperatureBandChart";

function fmt(iso: string): string {
  return new Date(iso).toLocaleString();
}

/**
 * ReadingsPage — the live view for the fixed device (coldbox-01): latest
 * temperature/humidity/shock as KPIs, a temperature-vs-threshold chart, and
 * the raw reading history. Everything here is GET /api/readings/ and
 * GET /api/thresholds/, refetched by RTK Query — no local/mock state.
 */
export default function ReadingsPage() {
  const { data: readings = [], isLoading: readingsLoading } =
    useGetReadingsQuery();
  const { data: thresholds } = useGetThresholdsQuery();

  // Backend returns readings ordered newest-first (SensorReadingListCreateView
  // orders by -recorded_at); the chart wants oldest-first.
  const chronological = [...readings].reverse();
  const latest = readings[0];

  if (readingsLoading) {
    return (
      <Card title="Readings">
        <p className="mt-2 text-[13px] text-muted">Loading…</p>
      </Card>
    );
  }

  if (!latest) {
    return (
      <EmptyState
        title="No readings yet"
        body="Readings appear here as soon as the simulator or device starts posting to /api/readings/."
      />
    );
  }

  const tempUnsafe =
    thresholds !== undefined &&
    (latest.temperature > thresholds.maximum_temperature ||
      latest.temperature < thresholds.minimum_temperature);
  const humidityUnsafe =
    thresholds !== undefined && latest.humidity > thresholds.maximum_humidity;
  const shockUnsafe =
    thresholds !== undefined && latest.shock > thresholds.maximum_shock;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi
          value={`${latest.temperature.toFixed(1)}°C`}
          label="Temperature"
          accent={tempUnsafe ? "var(--crit)" : "var(--safe)"}
          note={latest.device_id}
        />
        <Kpi
          value={`${latest.humidity.toFixed(1)}%`}
          label="Humidity"
          accent={humidityUnsafe ? "var(--crit)" : "var(--safe)"}
        />
        <Kpi
          value={`${latest.shock.toFixed(2)}g`}
          label="Shock"
          accent={shockUnsafe ? "var(--crit)" : "var(--safe)"}
        />
      </div>

      {thresholds && (
        <Card
          title="Temperature"
          cardsub={`Band: ${thresholds.minimum_temperature}–${thresholds.maximum_temperature} °C`}
        >
          <TemperatureBandChart
            readings={chronological}
            band={{
              min: thresholds.minimum_temperature,
              max: thresholds.maximum_temperature,
            }}
          />
        </Card>
      )}

      <Card title="Recent readings" cardsub={`${readings.length} total`}>
        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-2.5 font-bold">RECORDED</th>
              <th className="border-b border-line pb-2.5 font-bold">DEVICE</th>
              <th className="border-b border-line pb-2.5 font-bold">TEMP</th>
              <th className="border-b border-line pb-2.5 font-bold">RH</th>
              <th className="border-b border-line pb-2.5 font-bold">SHOCK</th>
            </tr>
          </thead>
          <tbody>
            {readings.slice(0, 20).map((reading) => (
              <tr key={reading.id} className="text-[13px]">
                <td className="border-b border-line py-[11px] font-mono text-muted">
                  {fmt(reading.recorded_at)}
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  {reading.device_id}
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  {reading.temperature.toFixed(1)}°C
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  {reading.humidity.toFixed(1)}%
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  {reading.shock.toFixed(2)}g
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
