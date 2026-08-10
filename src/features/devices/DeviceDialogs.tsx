import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  useDeleteDeviceMutation,
  useGetDevicesQuery,
  useGetShipmentsQuery,
  useRegisterDeviceMutation,
  useUpdateDeviceMutation,
} from "../../api/coldlineApi";
import { FIRMWARE } from "../../api/fixtures";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { useToast } from "../../components/ui/toastContext";
import { route, shipmentUsing } from "../shipments/shipmentUtils";
import type { DialogState } from "../dialogs/useDialog";

const DEV_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

interface DeviceFormValues {
  id: string;
  fw: string;
  batt: string;
  online: string;
  ship: string;
}

interface DeviceDialogsProps {
  dialog: DialogState | null;
  onClose: () => void;
}

/**
 * DeviceDialogs — the Register/Edit/Delete device dialogs, ported from
 * dlgRegisterDevice/dlgEditDevice/dlgDeleteDevice (coldline_prototype.html
 * lines 723-794). Uses useDialog state and the Field/Modal primitives.
 */
export default function DeviceDialogs({ dialog, onClose }: DeviceDialogsProps) {
  const { notify: toast } = useToast();
  const { data: shipments = [] } = useGetShipmentsQuery();
  const { data: devices = [] } = useGetDevicesQuery();

  const [registerDevice] = useRegisterDeviceMutation();
  const [updateDevice] = useUpdateDeviceMutation();
  const [deleteDevice] = useDeleteDeviceMutation();

  const [values, setValues] = useState<DeviceFormValues>({
    id: "",
    fw: FIRMWARE[0],
    batt: "100",
    online: "yes",
    ship: "",
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof DeviceFormValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);

  const isNew = dialog?.name === "registerDevice";
  const isEdit = dialog?.name === "editDevice";
  const isDelete = dialog?.name === "deleteDevice";

  const target = devices.find((d) => d.id === dialog?.target);

  useEffect(() => {
    if (!dialog) return;
    if (dialog.name === "editDevice" && target) {
      setValues({
        id: target.id,
        fw: target.fw,
        batt: String(target.batt),
        online: target.online ? "yes" : "no",
        ship: "",
      });
    } else if (dialog.name === "registerDevice") {
      const n = devices.length + 1;
      setValues({
        id: `pi-edge-${String(n).padStart(2, "0")}`,
        fw: FIRMWARE[0],
        batt: "100",
        online: "yes",
        ship: "",
      });
    }
    setErrors({});
    setFormError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog?.name, dialog?.target]);

  const setField = (key: keyof DeviceFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  };

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (isNew) {
      if (!DEV_RE.test(values.id.trim())) {
        next.id = "Lowercase letters, digits and hyphens only.";
      } else if (devices.some((d) => d.id === values.id.trim())) {
        next.id = `${values.id.trim()} is already registered.`;
      }
    }
    const batt = Number(values.batt);
    if (
      values.batt.trim() === "" ||
      Number.isNaN(batt) ||
      batt < 0 ||
      batt > 100
    ) {
      next.batt = "Enter a whole number between 0 and 100.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    try {
      if (isNew) {
        const created = await registerDevice({
          id: values.id.trim(),
          fw: values.fw,
          batt: Math.round(Number(values.batt)),
          ship: values.ship || undefined,
        }).unwrap();
        toast(
          "Device registered",
          `${created.id}${values.ship ? ` · bound to ${values.ship}` : " · unassigned"}`,
          "ok",
        );
      } else if (isEdit && target) {
        await updateDevice({
          id: target.id,
          fw: values.fw,
          batt: Math.round(Number(values.batt)),
          online: values.online === "yes",
        }).unwrap();
        toast("Device updated", `${target.id} saved`, "ok");
      }
      onClose();
    } catch {
      setFormError("Something went wrong saving the device. Try again.");
    }
  };

  const handleDelete = async () => {
    if (!target) return;
    try {
      await deleteDevice(target.id).unwrap();
      toast("Device deleted", `${target.id} removed`, "warn");
      onClose();
    } catch {
      setFormError("Could not delete the device. Try again.");
    }
  };

  const owner = target ? shipmentUsing(shipments, target.id) : undefined;
  const unassignedShipments = shipments.filter((s) => !s.dev);

  return (
    <>
      {(isNew || isEdit) && (
        <Modal
          open={Boolean(dialog)}
          onClose={onClose}
          title={isNew ? "Register device" : `Edit ${target?.id ?? ""}`}
          subtitle={
            isNew
              ? "Creates the device identity that Azure IoT Hub will authenticate."
              : owner
                ? `Currently reporting for ${owner.id}.`
                : "Not assigned to any shipment."
          }
          footer={
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" form="device-dialog-form">
                {isNew ? "Register device" : "Save changes"}
              </Button>
            </>
          }
        >
          <form id="device-dialog-form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="mb-4 rounded-[6px] border-l-[3px] border-crit bg-crit-bg px-3.5 py-2.5 text-[12px] font-semibold text-crit">
                {formError}
              </div>
            )}
            {isNew && (
              <Field
                label="Device ID"
                required
                hint="Lowercase letters, digits and hyphens. This becomes the IoT Hub device identity."
                error={errors.id}
                bad={Boolean(errors.id)}
                inputProps={{
                  value: values.id,
                  onChange: (e) => setField("id", e.target.value),
                }}
              />
            )}
            <Field
              as="select"
              label="Firmware"
              options={FIRMWARE}
              hint="A firmware change is pushed as a device twin update on next connect."
              selectProps={{
                value: values.fw,
                onChange: (e) => setField("fw", e.target.value),
              }}
            />
            <Field
              label="Battery %"
              required
              error={errors.batt}
              bad={Boolean(errors.batt)}
              inputProps={{
                type: "number",
                value: values.batt,
                onChange: (e) => setField("batt", e.target.value),
              }}
            />
            {isEdit && (
              <Field
                as="select"
                label="Reporting"
                options={[
                  { value: "yes", label: "Reporting" },
                  { value: "no", label: "Offline" },
                ]}
                selectProps={{
                  value: values.online,
                  onChange: (e) => setField("online", e.target.value),
                }}
              />
            )}
            {isNew && (
              <Field
                as="select"
                label="Assign to shipment"
                options={[
                  { value: "", label: "— Leave unassigned —" },
                  ...unassignedShipments.map((s) => ({
                    value: s.id,
                    label: `${s.id} · ${route(s)}`,
                  })),
                ]}
                hint="Only shipments without a device are listed."
                selectProps={{
                  value: values.ship,
                  onChange: (e) => setField("ship", e.target.value),
                }}
              />
            )}
          </form>
        </Modal>
      )}

      {isDelete && target && (
        <ConfirmDialog
          open={Boolean(dialog)}
          onClose={onClose}
          title={`Delete ${target.id}?`}
          confirmLabel="Delete device"
          danger
          footNote="This cannot be undone"
          onConfirm={handleDelete}
        >
          {owner ? (
            <p>
              <b>{target.id}</b> is currently reporting for <b>{owner.id}</b>.
              Deleting it leaves that shipment with no telemetry source until
              you assign another device. Its temperature will show as unknown
              and no breach rules can fire against it.
            </p>
          ) : (
            <p>
              <b>{target.id}</b> is not assigned to any shipment. Removing it
              revokes its IoT Hub identity.
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
