import {
  useGetBreachesQuery,
  useExportBreachesCsvMutation,
} from "../../api/coldlineApi";
import { hhmmss } from "../audit/utils";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import AuditLog from "../audit/AuditLog";
import { useToast } from "../../components/ui/toastContext";

const RULE_COLOR: Record<string, string> = {
  TEMP_MAX: "#B3261E",
  TEMP_MIN: "#B3261E",
  TEMP_RECOVERED: "#0E7C66",
  RH_MAX: "#C8891B",
  SHOCK_MAX: "#C8891B",
};

/**
 * BreachesPage — reproduces viewBreaches() from coldline_prototype.html
 * (lines 1101-1116): the breach log table with CSV export, then the
 * AuditLog card.
 */
export default function BreachesPage() {
  const { data: breaches = [] } = useGetBreachesQuery();
  const [exportCsv] = useExportBreachesCsvMutation();
  const { notify: toast } = useToast();

  const handleExport = async () => {
    try {
      const rows = await exportCsv().unwrap();
      const csv = rows
        .map((row) =>
          row
            .map((cell) => (cell.includes(",") ? `"${cell}"` : cell))
            .join(","),
        )
        .join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "breach_log.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast(
        "Breach log exported",
        `${breaches.length} rows written to breach_log.csv`,
        "ok",
      );
    } catch {
      toast("Export failed", "Could not build the CSV.", "err");
    }
  };

  return (
    <div className="space-y-5">
      <Card
        title="Breach log"
        cardsub={`${breaches.length} event${breaches.length === 1 ? "" : "s"} this session`}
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
                <th className="border-b border-line pb-2.5 font-bold">TIME</th>
                <th className="border-b border-line pb-2.5 font-bold">
                  SHIPMENT
                </th>
                <th className="border-b border-line pb-2.5 font-bold">RULE</th>
                <th className="border-b border-line pb-2.5 font-bold">
                  DETAIL
                </th>
                <th className="hidden border-b border-line pb-2.5 font-bold md:table-cell">
                  OUTCOME
                </th>
              </tr>
            </thead>
            <tbody>
              {breaches.map((breach) => (
                <tr key={breach.id} className="text-[13px]">
                  <td className="border-b border-line py-[11px] font-mono text-muted">
                    {hhmmss(breach.t)}
                  </td>
                  <td className="border-b border-line py-[11px] font-mono">
                    <b className="text-text">{breach.ship}</b>
                  </td>
                  <td
                    className="border-b border-line py-[11px] font-mono font-bold"
                    style={{ color: RULE_COLOR[breach.rule] ?? "#5E7480" }}
                  >
                    {breach.rule}
                  </td>
                  <td className="border-b border-line py-[11px]">
                    {breach.detail}
                  </td>
                  <td className="hidden border-b border-line py-[11px] text-muted md:table-cell">
                    {breach.outcome}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="mt-3.5 rounded-[10px] border-[1.5px] border-dashed border-line bg-canvas px-5 py-[34px] text-center">
            <b className="block text-[14px]">Nothing logged yet</b>
            <p className="mx-auto mt-1.5 mb-0 max-w-[380px] text-[12px] leading-[1.6] text-muted">
              Breach records appear here the moment a reading leaves its band.
              Nothing is deleted, even if the shipment is.
            </p>
          </div>
        )}
      </Card>

      <AuditLog />
    </div>
  );
}
