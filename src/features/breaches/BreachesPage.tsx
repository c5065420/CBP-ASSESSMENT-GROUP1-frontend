import { useGetBreachesQuery, useAcknowledgeBreachMutation } from "../../api/coldlineApi";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Pill from "../../components/ui/Pill";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../components/ui/toastContext";
import type { Breach, BreachStatus } from "../../api/types";

const STATUS_VARIANT: Record<BreachStatus, "crit" | "warn" | "safe"> = {
  OPEN: "crit",
  ACKNOWLEDGED: "warn",
  RESOLVED: "safe",
};

const TYPE_COLOR: Record<Breach["breach_type"], string> = {
  HIGH_TEMPERATURE: "#B3261E",
  LOW_TEMPERATURE: "#B3261E",
  HIGH_HUMIDITY: "#C8891B",
  HIGH_SHOCK: "#C8891B",
};

function fmt(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

function toCsv(breaches: Breach[]): string {
  const rows = [
    ["opened_at", "breach_type", "measured_value", "threshold_value", "status", "resolved_at"],
    ...breaches.map((b) => [
      b.opened_at,
      b.breach_type,
      String(b.measured_value),
      String(b.threshold_value),
      b.status,
      b.resolved_at ?? "",
    ]),
  ];
  return rows
    .map((row) => row.map((cell) => (cell.includes(",") ? `"${cell}"` : cell)).join(","))
    .join("\n");
}

/**
 * BreachesPage — the real breach log for coldbox-01, sourced entirely from
 * GET /api/breaches/. Acknowledging a breach calls the real endpoint; only
 * OPEN breaches can be acknowledged (the backend rejects anything else).
 */
export default function BreachesPage() {
  const { data: breaches = [], isLoading } = useGetBreachesQuery();
  const [acknowledgeBreach, { isLoading: isAcking }] =
    useAcknowledgeBreachMutation();
  const { notify: toast } = useToast();

  const handleAcknowledge = async (id: number) => {
    try {
      await acknowledgeBreach(id).unwrap();
      toast("Breach acknowledged", `Breach #${id} acknowledged`, "ok");
    } catch {
      toast("Acknowledge failed", "Could not acknowledge the breach.", "err");
    }
  };

  const handleExport = () => {
    const csv = toCsv(breaches);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "breach_log.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast("Breach log exported", `${breaches.length} rows written to breach_log.csv`, "ok");
  };

  if (isLoading) {
    return (
      <Card title="Breach log">
        <p className="mt-2 text-[13px] text-muted">Loading…</p>
      </Card>
    );
  }

  return (
    <Card
      title="Breach log"
      cardsub={`${breaches.length} breach${breaches.length === 1 ? "" : "es"} recorded`}
      actions={
        <Button
          size="sm"
          variant="ghost"
          onClick={handleExport}
          disabled={breaches.length === 0}
        >
          Export CSV
        </Button>
      }
    >
      {breaches.length > 0 ? (
        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-2.5 font-bold">OPENED</th>
              <th className="border-b border-line pb-2.5 font-bold">TYPE</th>
              <th className="border-b border-line pb-2.5 font-bold">MEASURED</th>
              <th className="border-b border-line pb-2.5 font-bold">LIMIT</th>
              <th className="border-b border-line pb-2.5 font-bold">STATUS</th>
              <th className="border-b border-line pb-2.5 font-bold" />
            </tr>
          </thead>
          <tbody>
            {breaches.map((breach) => (
              <tr key={breach.id} className="text-[13px]">
                <td className="border-b border-line py-[11px] font-mono text-muted">
                  {fmt(breach.opened_at)}
                </td>
                <td
                  className="border-b border-line py-[11px] font-mono font-bold"
                  style={{ color: TYPE_COLOR[breach.breach_type] }}
                >
                  {breach.breach_type}
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  {breach.measured_value}
                </td>
                <td className="border-b border-line py-[11px] font-mono text-muted">
                  {breach.threshold_value}
                </td>
                <td className="border-b border-line py-[11px]">
                  <Pill variant={STATUS_VARIANT[breach.status]}>
                    {breach.status}
                  </Pill>
                </td>
                <td className="border-b border-line py-[11px] text-right">
                  {breach.status === "OPEN" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isAcking}
                      onClick={() => handleAcknowledge(breach.id)}
                    >
                      Acknowledge
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState
          title="Nothing logged yet"
          body="Breach records appear here the moment a reading leaves the configured band."
          className="mt-3.5"
        />
      )}
    </Card>
  );
}
