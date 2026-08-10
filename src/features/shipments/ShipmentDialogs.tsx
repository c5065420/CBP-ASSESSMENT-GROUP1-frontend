import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  useCreateShipmentMutation,
  useDeleteShipmentMutation,
  useGetDevicesQuery,
  useGetShipmentsQuery,
  useUpdateShipmentMutation,
} from "../../api/coldlineApi";
import { CARGO } from "../../api/fixtures";
import type { Shipment } from "../../api/types";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../components/ui/toastContext";
import { freeDevices, route, shipmentUsing } from "./shipmentUtils";
import type { DialogState } from "../dialogs/useDialog";

const REF_RE = /^SH-\d{4}$/;

interface ShipmentFormValues {
  id: string;
  from: string;
  to: string;
  cargo: string;
  dev: string;
}

const emptyValues: ShipmentFormValues = {
  id: "",
  from: "Sheffield",
  to: "",
  cargo: CARGO[0].v,
  dev: "",
};

interface ShipmentDialogsProps {
  dialog: DialogState | null;
  onClose: () => void;
  /** Fired with a shipment id after create/update — pages can select it. */
  onCreated?: (id: string) => void;
}

/**
 * ShipmentDialogs — the New/Edit/Delete shipment dialogs, ported from
 * dlgNewShipment/dlgEditShipment/dlgDeleteShipment (coldline_prototype.html
 * lines 635-721). Uses useDialog state and the Field/Modal primitives.
 */
export default function ShipmentDialogs({
  dialog,
  onClose,
  onCreated,
}: ShipmentDialogsProps) {
  const navigate = useNavigate();
  const { notify: toast } = useToast();
  const { data: shipments = [] } = useGetShipmentsQuery();
  const { data: devices = [] } = useGetDevicesQuery();

  const [createShipment] = useCreateShipmentMutation();
  const [updateShipment] = useUpdateShipmentMutation();
  const [deleteShipment] = useDeleteShipmentMutation();

  const [values, setValues] = useState<ShipmentFormValues>(emptyValues);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ShipmentFormValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);

  /* Re-init fields whenever a shipment dialog opens for a given target. */
  useEffect(() => {
    if (!dialog) return;
    if (dialog.name === "editShipment" || dialog.name === "deleteShipment") {
      const target = shipments.find((s) => s.id === dialog.target);
      if (target) {
        setValues({
          id: target.id,
          from: target.from,
          to: target.to,
          cargo: target.cargo,
          dev: target.dev ?? "",
        });
      }
    } else if (dialog.name === "newShipment") {
      setValues({ ...emptyValues, id: nextRef(shipments) });
    }
    setErrors({});
    setFormError(null);
  }, [dialog, shipments]);

  const isNew = dialog?.name === "newShipment";
  const isEdit = dialog?.name === "editShipment";
  const isDelete = dialog?.name === "deleteShipment";

  const available = useMemo(
    () => freeDevices(shipments, devices),
    [shipments, devices],
  );
  const target = useMemo(
    () =>
      isEdit || isDelete
        ? shipments.find((s) => s.id === dialog?.target)
        : undefined,
    [dialog, shipments, isEdit, isDelete],
  );

  const setField = (key: keyof ShipmentFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  };

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (isNew && !REF_RE.test(values.id.trim())) {
      next.id = "Use the format SH-2419 (two letters, hyphen, four digits).";
    } else if (isNew && shipments.some((s) => s.id === values.id.trim())) {
      next.id = `${values.id.trim()} already exists.`;
    }
    if (values.from.trim().length < 2)
      next.from = "Enter a depot or city name.";
    if (values.to.trim().length < 2) {
      next.to = "Enter a depot or city name.";
    } else if (
      values.to.trim().toLowerCase() === values.from.trim().toLowerCase()
    ) {
      next.to = "Destination must differ from origin.";
    }
    if (values.dev) {
      const owner = shipmentUsing(shipments, values.dev);
      if (owner && owner.id !== values.id) {
        next.dev = `${values.dev} is already assigned to ${owner.id}.`;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    try {
      if (isNew) {
        const created = await createShipment({
          id: values.id.trim(),
          from: values.from.trim(),
          to: values.to.trim(),
          dev: values.dev || null,
          cargo: values.cargo,
          t: CARGO.find((c) => c.v === values.cargo)?.seed ?? 4.6,
          rh: 58,
          shock: 0.3,
          relay: false,
          autoRelay: false,
        }).unwrap();
        toast("Shipment created", `${created.id} · ${route(created)}`, "ok");
        onCreated?.(created.id);
      } else if (isEdit && target) {
        await updateShipment({
          id: target.id,
          from: values.from.trim(),
          to: values.to.trim(),
          cargo: values.cargo,
          dev: values.dev || null,
        }).unwrap();
        toast(
          "Shipment updated",
          `${target.id} · ${values.from} → ${values.to}`,
          "ok",
        );
      }
      onClose();
    } catch {
      setFormError("Something went wrong saving the shipment. Try again.");
    }
  };

  const handleDelete = async () => {
    if (!target) return;
    try {
      await deleteShipment(target.id).unwrap();
      toast("Shipment deleted", `${target.id} removed`, "warn");
      onClose();
    } catch {
      setFormError("Could not delete the shipment. Try again.");
    }
  };

  const blocked =
    isNew && available.length === 0 ? (
      <EmptyState
        title="No unassigned devices"
        body="Every registered device is already attached to a shipment. Register another device, or release one from its current shipment first."
        action={{
          label: "Go to Devices",
          onClick: () => {
            onClose();
            navigate("/devices");
          },
        }}
      />
    ) : null;

  const deviceOptions =
    isEdit && target
      ? [
          { value: "", label: "— No device assigned —" },
          ...available
            .filter((d) => d.id === target.dev)
            .map((d) => ({
              value: d.id,
              label: `${d.id} · ${d.fw} · ${d.batt}% · ${d.online ? "reporting" : "offline"}`,
            })),
          ...available
            .filter((d) => d.id !== target.dev)
            .map((d) => ({
              value: d.id,
              label: `${d.id} · ${d.fw} · ${d.batt}% · ${d.online ? "reporting" : "offline"}`,
            })),
        ]
      : [];

  return (
    <>
      {/* New / Edit form modal */}
      {(isNew || isEdit) && (
        <Modal
          open={Boolean(dialog)}
          onClose={onClose}
          title={isNew ? "New shipment" : `Edit ${target?.id ?? ""}`}
          subtitle={
            isNew
              ? "Creates a shipment record and binds one edge device to it."
              : "Reassigning the device moves telemetry to the new hardware immediately."
          }
          footNote={
            !isNew
              ? undefined
              : available.length
                ? `${available.length} device${available.length > 1 ? "s" : ""} available`
                : undefined
          }
          footer={
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" form="shipment-dialog-form">
                {isNew ? "Create shipment" : "Save changes"}
              </Button>
            </>
          }
        >
          {blocked ?? (
            <form id="shipment-dialog-form" onSubmit={handleSubmit} noValidate>
              {formError && (
                <div className="mb-4 rounded-[6px] border-l-[3px] border-crit bg-crit-bg px-3.5 py-2.5 text-[12px] font-semibold text-crit">
                  {formError}
                </div>
              )}
              {isNew && (
                <Field
                  label="Shipment reference"
                  required
                  hint={
                    <>
                      Format <b>SH-####</b>. Must be unique across the fleet.
                    </>
                  }
                  error={errors.id}
                  bad={Boolean(errors.id)}
                  inputProps={{
                    value: values.id,
                    onChange: (e) => setField("id", e.target.value),
                  }}
                />
              )}
              <Field
                label="Origin"
                required
                error={errors.from}
                bad={Boolean(errors.from)}
                inputProps={{
                  value: values.from,
                  onChange: (e) => setField("from", e.target.value),
                }}
              />
              <Field
                label="Destination"
                required
                error={errors.to}
                bad={Boolean(errors.to)}
                inputProps={{
                  value: values.to,
                  placeholder: "e.g. Manchester",
                  onChange: (e) => setField("to", e.target.value),
                }}
              />
              <Field
                as="select"
                label="Cargo type"
                options={CARGO.map((c) => c.v)}
                hint="Cargo type sets the safe band. Vaccine and pharmaceutical use the editable fleet band; the rest are fixed."
                selectProps={{
                  value: values.cargo,
                  onChange: (e) => setField("cargo", e.target.value),
                }}
              />
              {isEdit && (
                <Field
                  as="select"
                  label="Edge device"
                  options={deviceOptions}
                  hint="Devices bound to another shipment are hidden."
                  error={errors.dev}
                  bad={Boolean(errors.dev)}
                  selectProps={{
                    value: values.dev,
                    onChange: (e) => setField("dev", e.target.value),
                  }}
                />
              )}
            </form>
          )}
        </Modal>
      )}

      {/* Delete confirm */}
      {isDelete && target && (
        <ConfirmDialog
          open={Boolean(dialog)}
          onClose={onClose}
          title={`Delete ${target.id}?`}
          confirmLabel="Delete shipment"
          danger
          footNote="This cannot be undone"
          onConfirm={handleDelete}
        >
          <p>
            <b>{route(target)}</b> carrying {target.cargo.toLowerCase()} will be
            removed.
          </p>
          {target.dev && (
            <p className="mt-3">
              Device <b>{target.dev}</b> will be released and become available
              for another shipment.
            </p>
          )}
          <p className="mt-3">
            Its breach record(s) stay in the log for audit purposes.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

/** Suggest the next free SH-#### reference, never duplicating an existing one. */
function nextRef(shipments: Shipment[]): string {
  let n = 2424;
  while (shipments.some((s) => s.id === `SH-${n}`)) n += 1;
  return `SH-${n}`;
}
