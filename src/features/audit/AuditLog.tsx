import { useGetAuditLogQuery } from "../../api/coldlineApi";
import Card from "../../components/ui/Card";
import { hhmmss } from "./utils";

interface AuditLogProps {
  /** Max rows to show. Default 8, matching the HTML's slice(0,8). */
  limit?: number;
}

/**
 * AuditLog — reproduces auditCard() from coldline_prototype.html
 * (lines 1141-1155): every mutating action with the user who performed it.
 * Used by the Devices, Thresholds, Breaches, and Users pages.
 */
export default function AuditLog({ limit = 8 }: AuditLogProps) {
  const { data: audit = [] } = useGetAuditLogQuery();

  return (
    <Card
      title="Audit log"
      cardsub="Every mutating action, with the user who performed it"
    >
      {audit.length > 0 ? (
        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-2.5 font-bold">TIME</th>
              <th className="border-b border-line pb-2.5 font-bold">USER</th>
              <th className="border-b border-line pb-2.5 font-bold">ACTION</th>
              <th className="hidden border-b border-line pb-2.5 font-bold md:table-cell">
                TARGET
              </th>
              <th className="hidden border-b border-line pb-2.5 font-bold md:table-cell">
                ROLE
              </th>
            </tr>
          </thead>
          <tbody>
            {audit.slice(0, limit).map((entry, index) => (
              <tr key={`${entry.t}-${index}`} className="text-[13px]">
                <td className="border-b border-line py-[11px] font-mono text-muted">
                  {hhmmss(entry.t)}
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  <b className="text-text">{entry.who}</b>
                </td>
                <td className="border-b border-line py-[11px] font-mono">
                  {entry.action}
                </td>
                <td className="hidden border-b border-line py-[11px] font-mono text-muted md:table-cell">
                  {entry.target}
                </td>
                <td className="hidden border-b border-line py-[11px] text-muted md:table-cell">
                  {entry.role}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-3.5 rounded-[10px] border-[1.5px] border-dashed border-line bg-canvas px-5 py-[22px] text-center">
          <b className="block text-[14px]">Nothing logged yet</b>
          <p className="mt-1 text-[12px] leading-[1.6] text-muted">
            Actions you take this session will appear here.
          </p>
        </div>
      )}
    </Card>
  );
}
