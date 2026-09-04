import { useEffect, useMemo, useState } from "react";
import {
  useGetThresholdsQuery,
  useUpdateThresholdsMutation,
} from "../../api/coldlineApi";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Field from "../../components/ui/Field";
import Pill from "../../components/ui/Pill";
import { useToast } from "../../components/ui/toastContext";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../auth/authSlice";
import { parseDraft, thCurrent, thDirty, thValidate } from "./thresholdUtils";
import type { DraftValues } from "./thresholdUtils";

/**
 * ThresholdCard — an admin-editable form bound directly to the backend's
 * ThresholdConfig. Only the four fields the backend actually persists are
 * shown; there is no sample-interval or hysteresis field on this model.
 */
export default function ThresholdCard() {
  const isAdmin = useAppSelector(selectIsAdmin);
  const { notify: toast } = useToast();

  const { data: settings, isLoading } = useGetThresholdsQuery();
  const [updateThresholds, { isLoading: isSaving }] =
    useUpdateThresholdsMutation();

  const [draft, setDraft] = useState<DraftValues>({
    minimum_temperature: "2",
    maximum_temperature: "8",
    maximum_humidity: "70",
    maximum_shock: "2",
  });
  const [error, setError] = useState<string | null>(null);

  /* Sync the draft to the saved settings when they first load / change. */
  useEffect(() => {
    if (settings) setDraft(thCurrent(settings));
  }, [settings]);

  const dirty = useMemo(
    () => (settings ? thDirty(draft, settings) : false),
    [draft, settings],
  );

  const save = async () => {
    if (!settings) return;
    const parsed = parseDraft(draft);
    const message = thValidate(parsed);
    if (message) {
      setError(message);
      return;
    }
    setError(null);

    try {
      await updateThresholds(parsed).unwrap();
      toast(
        "Thresholds saved",
        `${parsed.minimum_temperature}–${parsed.maximum_temperature} °C · applies on the next reading`,
        "ok",
      );
    } catch {
      toast("Save failed", "Could not save the thresholds.", "err");
    }
  };

  const discard = () => {
    if (settings) setDraft(thCurrent(settings));
    setError(null);
    toast("Changes discarded", "The saved thresholds are unchanged", "ok");
  };

  const fields: Array<{ key: keyof DraftValues; label: string; step?: number }> = [
    { key: "minimum_temperature", label: "Min °C", step: 0.5 },
    { key: "maximum_temperature", label: "Max °C", step: 0.5 },
    { key: "maximum_humidity", label: "Max RH %" },
    { key: "maximum_shock", label: "Max shock g", step: 0.1 },
  ];

  if (isLoading) {
    return (
      <Card title="Thresholds">
        <p className="mt-2 text-[13px] text-muted">Loading…</p>
      </Card>
    );
  }

  return (
    <Card
      title="Thresholds"
      cardsub="Governs coldbox-01. Applies on the next reading."
      actions={dirty ? <Pill variant="warn">UNSAVED</Pill> : undefined}
    >
      <div className="mt-4 grid grid-cols-2 gap-3">
        {fields.map(({ key, label, step }) => (
          <Field
            key={key}
            label={label}
            inputProps={{
              type: "number",
              step,
              value: draft[key],
              disabled: !isAdmin || isSaving,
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
          <Button size="sm" onClick={save} disabled={!dirty || isSaving}>
            {isSaving ? "Saving…" : "Save"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={discard}
            disabled={!dirty || isSaving}
          >
            Discard
          </Button>
        </div>
      ) : (
        <div className="mt-2 rounded-[8px] border-l-[3px] border-warn bg-warn-bg px-4 py-3">
          <b className="block text-[13px] text-warn">Read only</b>
          <small className="text-[11.5px] text-muted">
            Only an Admin can change thresholds.
          </small>
        </div>
      )}
    </Card>
  );
}
