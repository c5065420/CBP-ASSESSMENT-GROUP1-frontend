import AuditLog from "../audit/AuditLog";
import Card from "../../components/ui/Card";
import ThresholdCard from "./ThresholdCard";

/**
 * ThresholdsPage — reproduces viewThresholds() from coldline_prototype.html
 * (lines 1087-1099): the ThresholdCard on the left and the "How this behaves"
 * explainer on the right, then the AuditLog card.
 */
export default function ThresholdsPage() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <ThresholdCard />
        <Card title="How this behaves">
          <p className="mt-2 text-[12px] leading-[1.6] text-muted">
            These values are the whole rule engine. Change the maximum and
            breach detection re-evaluates on the very next reading — no
            redeploy, no device reflash. They are pushed to the Raspberry Pi as
            a device twin update so the edge can alarm locally if the uplink
            drops.
          </p>
          <p className="mt-4 text-[12px] leading-[1.6] text-muted">
            <b className="text-text">Hysteresis</b> is the margin the reading
            must fall below the maximum before an automatically engaged relay
            releases. Set it to zero and the relay chatters on and off around
            the threshold, overshooting the floor.
          </p>
          <p className="mt-4 text-[12px] leading-[1.6] text-muted">
            Chilled produce, dairy and frozen cargo use fixed bands set by cargo
            type and are not affected by this form.
          </p>
        </Card>
      </div>

      <AuditLog />
    </div>
  );
}
