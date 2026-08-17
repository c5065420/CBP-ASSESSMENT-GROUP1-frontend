import { useEffect, useMemo, useState } from "react";
import {
  useGetDevicesQuery,
  useGetShipmentsQuery,
  useGetThresholdsQuery,
  useResetThresholdsMutation,
  useUpdateThresholdsMutation,
} from "../../api/coldlineApi";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Field from "../../components/ui/Field";
import Pill from "../../components/ui/Pill";
import { useToast } from "../../components/ui/toastContext";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../auth/authSlice";
import { bandImpact, thCurrent, thDirty, thValidate } from "./thresholdUtils";
import type { DraftValues } from "./thresholdUtils";

interface ParsedDraft {
  min: number;
  max: number;
  rhMax: number;
  shockMax: number;
  interval: number;
  hys: number;
}

function parseDraft(draft: DraftValues): ParsedDraft {
  return {
    min: parseFloat(draft.min),
    max: parseFloat(draft.max),
    rhMax: parseFloat(draft.rhMax),
    shockMax: parseFloat(draft.shockMax),
    interval: parseFloat(draft.interval),
    hys: parseFloat(draft.hysteresis),
  };
}

/**
 * ThresholdCard — ports thresholdCard() from coldline_prototype.html
 * (lines 1035-1061): a draft-bound fleet band form with UNSAVED pill,
 * save/discard/reset actions, inline validation and a narrow-band impact
 * confirmation before saving.
 */
export default function ThresholdCard() {
  const isAdmin = useAppSelector(selectIsAdmin);
  const { notify: toast } = useToast();

  const { data: shipments = [] } = useGetShipmentsQuery();
  const { data: devices = [] } = useGetDevicesQuery();
  const { data: settings } = useGetThresholdsQuery();
  const [updateThresholds] = useUpdateThresholdsMutation();
  const [resetThresholds] = useResetThresholdsMutation();

  const [draft, setDraft] = useState<DraftValues>({
    min: "2",
    max: "8",
    rhMax: "70",
    shockMax: "1.5",
    interval: "30",
    hysteresis: "1",
  });
  const [error, setError] = useState<string | null>(null);
  const [impactOpen, setImpactOpen] = useState(false);
  const [pending, setPending] = useState<ParsedDraft | null>(null);

  /* Sync the draft to the saved settings when they first load / reset. */
  useEffect(() => {
    if (settings) setDraft(thCurrent(settings));
  }, [settings]);

  const dirty = useMemo(
    () => (settings ? thDirty(draft, settings) : false),
    [draft, settings],
  );

  const commit = async (parsed: ParsedDraft) => {
    try {
      await updateThresholds({
        thresholds: {
          min: parsed.min,
          max: parsed.max,
          rhMax: parsed.rhMax,
          shockMax: parsed.shockMax,
          interval: parsed.interval,
        },
        hysteresis: parsed.hys,
      }).unwrap();
      toast(
        "Fleet band saved",
        `${parsed.min}–${parsed.max} °C · applies on the next reading`,
        "ok",
      );
    } catch {
      toast("Save failed", "Could not save the fleet band.", "err");
    }
  };

  const save = async () => {
    if (!settings) return;
    const parsed = parseDraft(draft);
    const message = thValidate(parsed);
    if (message) {
      setError(message);
      return;
    }
    setError(null);

    const hit = bandImpact(
      shipments,
      devices,
      { min: settings.thresholds.min, max: settings.thresholds.max },
      { min: parsed.min, max: parsed.max },
    );
    if (hit.length > 0) {
      setPending(parsed);
      setImpactOpen(true);
      return;
    }
    await commit(parsed);
  };

  const discard = () => {
    if (settings) setDraft(thCurrent(settings));
    setError(null);
    toast("Changes discarded", "The saved band is unchanged", "ok");
  };

  const handleReset = async () => {
    try {
      await resetThresholds().unwrap();
      toast("Fleet band reset", "Back to 2–8 °C defaults", "ok");
    } catch {
      toast("Reset failed", "Could not reset the fleet band.", "err");
    }
  };

  const pendingImpact = useMemo(() => {
    if (!pending || !settings) return [];
    return bandImpact(
      shipments,
      devices,
      { min: settings.thresholds.min, max: settings.thresholds.max },
      { min: pending.min, max: pending.max },
    );
  }, [pending, settings, shipments, devices]);

  const fields: Array<{
    key: keyof DraftValues;
    label: string;
    step?: number;
    /** Not yet persisted by the backend's ThresholdConfig model. */
    unsupported?: boolean;
  }> = [
    { key: "min", label: "Min °C", step: 0.5 },
    { key: "max", label: "Max °C", step: 0.5 },
    { key: "rhMax", label: "Max RH %" },
    { key: "shockMax", label: "Max shock g", step: 0.1 },
    { key: "interval", label: "Sample interval s", unsupported: true },
    {
      key: "hysteresis",
      label: "Relay hysteresis °C",
      step: 0.1,
      unsupported: true,
    },
  ];

  return (
    <>
      <Card
        title="Fleet band"
        cardsub="Governs vaccine and pharmaceutical cargo. Applies on the next reading."
        actions={dirty ? <Pill variant="warn">UNSAVED</Pill> : undefined}
      >
        <div className="mt-4 grid grid-cols-2 gap-3">
          {fields.map(({ key, label, step, unsupported }) => (
            <Field
              key={key}
              label={label}
              hint={unsupported ? "Not saved by the backend yet" : undefined}
              inputProps={{
                type: "number",
                step,
                value: draft[key],
                disabled: !isAdmin || unsupported,
                onChange: (e) => {
                  setDraft((p) => ({ ...p, [key]: e.target.value }));
                  setError(null);
                },
              }}
            />
          ))}
        </div>

        {error && (
          <div className="mb-3 text-[11.5px] font-semibold text-crit">
            {error}
          </div>
        )}

        {isAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={save} disabled={!dirty}>
              Save band
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={discard}
              disabled={!dirty}
            >
              Discard
            </Button>
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto text-[12px] font-semibold text-steel hover:underline"
            >
              Reset to defaults
            </button>
          </div>
        ) : (
          <div className="mt-2 rounded-[8px] border-l-[3px] border-warn bg-warn-bg px-4 py-3">
            <b className="block text-[13px] text-warn">Read only</b>
            <small className="text-[11.5px] text-muted">
              Only an Admin can change the fleet band.
            </small>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={impactOpen}
        onClose={() => setImpactOpen(false)}
        title="This band breaches shipments immediately"
        confirmLabel="Save anyway"
        danger
        footNote={`${pendingImpact.length} shipment${pendingImpact.length === 1 ? "" : "s"} affected`}
        onConfirm={async () => {
          setImpactOpen(false);
          if (pending) await commit(pending);
        }}
      >
        <p>
          Saving a {pending?.min}–{pending?.max} °C band puts the following
          outside their limits on the next reading, firing breach records and
          engaging cooling:
        </p>
        <ul className="mt-3 list-inside list-disc space-y-1">
          {pendingImpact.map((s) => (
            <li key={s.id} className="font-mono text-[12px]">
              {s.id} — currently {s.t.toFixed(1)} °C
            </li>
          ))}
        </ul>
        <p className="mt-3">
          Widen the band or wait for these to settle if that is not what you
          intend.
        </p>
      </ConfirmDialog>
    </>
  );
}
