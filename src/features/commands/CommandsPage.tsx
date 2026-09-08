import { useGetCommandsQuery } from "../../api/coldlineApi";
import Card from "../../components/ui/Card";
import Pill from "../../components/ui/Pill";
import EmptyState from "../../components/ui/EmptyState";
import { formatFailureReason } from "./failureMessages";
import type { CommandStatus } from "../../api/types";

const STATUS_VARIANT: Record<CommandStatus, "warn" | "safe" | "crit"> = {
  PENDING: "warn",
  ACKNOWLEDGED: "safe",
  FAILED: "crit",
};

function fmt(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

export default function CommandsPage() {
  const { data: commands = [], isLoading } = useGetCommandsQuery();

  if (isLoading) {
    return (
      <Card title="Commands">
        <p className="mt-2 text-[13px] text-muted">Loading…</p>
      </Card>
    );
  }

  return (
    <Card
      title="Commands"
      cardsub={`${commands.length} command${commands.length === 1 ? "" : "s"} issued`}
    >
      {commands.length > 0 ? (
        <table className="mt-4 w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[15%]" />
            <col className="w-[14%]" />
            <col className="w-[17%]" />
            <col className="w-[15%]" />
            <col className="w-[39%]" />
          </colgroup>
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-3 pr-5 font-bold">
                CREATED
              </th>
              <th className="border-b border-line pb-3 pr-5 font-bold">TYPE</th>
              <th className="border-b border-line pb-3 pr-5 font-bold">
                STATUS
              </th>
              <th className="border-b border-line pb-3 pr-5 font-bold">
                ACKNOWLEDGED
              </th>
              <th className="border-b border-line pb-3 font-bold">FAILURE</th>
            </tr>
          </thead>
          <tbody>
            {commands.map((command) => (
              <tr key={command.id} className="text-[13px]">
                <td className="border-b border-line py-3.5 pr-5 align-top font-mono text-muted">
                  {fmt(command.created_at)}
                </td>
                <td className="border-b border-line py-3.5 pr-5 align-top font-mono font-bold">
                  {command.command_type}
                </td>
                <td className="border-b border-line py-3.5 pr-5 align-top">
                  <Pill variant={STATUS_VARIANT[command.status]}>
                    {command.status}
                  </Pill>
                </td>
                <td className="border-b border-line py-3.5 pr-5 align-top font-mono text-muted">
                  {fmt(command.acknowledged_at)}
                </td>
                <td className="border-b border-line py-3.5 align-top leading-[1.5]">
                  {command.failure_reason ? (
                    <span className="font-medium text-crit">
                      {formatFailureReason(
                        command.failure_reason,
                        command.command_type,
                      )}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState
          title="No commands yet"
          body="A command is created the moment a new breach opens cooling for high temperature, the buzzer for everything else."
          className="mt-3.5"
        />
      )}
    </Card>
  );
}
