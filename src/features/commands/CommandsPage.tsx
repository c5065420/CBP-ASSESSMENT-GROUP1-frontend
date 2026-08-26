import { useGetCommandsQuery } from "../../api/coldlineApi";
import Card from "../../components/ui/Card";
import Pill from "../../components/ui/Pill";
import EmptyState from "../../components/ui/EmptyState";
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

/**
 * CommandsPage — the simulated cooling/buzzer commands the backend created
 * in response to breaches, sourced from GET /api/commands/. Read-only:
 * acknowledging a command is restricted to the simulator's own machine
 * account (permissions.IsSimulator), so there's no action for a human user
 * to take here.
 */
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
        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-2.5 font-bold">CREATED</th>
              <th className="border-b border-line pb-2.5 font-bold">TYPE</th>
              <th className="border-b border-line pb-2.5 font-bold">STATUS</th>
              <th className="border-b border-line pb-2.5 font-bold">ACKNOWLEDGED</th>
              <th className="border-b border-line pb-2.5 font-bold">FAILURE</th>
            </tr>
          </thead>
          <tbody>
            {commands.map((command) => (
              <tr key={command.id} className="text-[13px]">
                <td className="border-b border-line py-[11px] font-mono text-muted">
                  {fmt(command.created_at)}
                </td>
                <td className="border-b border-line py-[11px] font-mono font-bold">
                  {command.command_type}
                </td>
                <td className="border-b border-line py-[11px]">
                  <Pill variant={STATUS_VARIANT[command.status]}>
                    {command.status}
                  </Pill>
                </td>
                <td className="border-b border-line py-[11px] font-mono text-muted">
                  {fmt(command.acknowledged_at)}
                </td>
                <td className="border-b border-line py-[11px] text-muted">
                  {command.failure_reason || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <EmptyState
          title="No commands yet"
          body="A command is created the moment a new breach opens — cooling for high temperature, the buzzer for everything else."
          className="mt-3.5"
        />
      )}
    </Card>
  );
}
