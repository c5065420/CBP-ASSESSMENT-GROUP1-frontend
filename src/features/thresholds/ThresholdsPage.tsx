import Card from "../../components/ui/Card";
import ThresholdCard from "./ThresholdCard";

export default function ThresholdsPage() {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <ThresholdCard />
      <Card title="How this behaves">
        <p className="mt-2 text-[12px] leading-[1.6] text-muted">
          These four values are the whole rule engine. Change the maximum and
          breach detection re-evaluates on the very next reading — no
          redeploy, no device reflash.
        </p>
        <p className="mt-4 text-[12px] leading-[1.6] text-muted">
          A reading exactly at a limit is treated as safe; only a value
          strictly beyond it opens a breach.
        </p>
      </Card>
    </div>
  );
}
