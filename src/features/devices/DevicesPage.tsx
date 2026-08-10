import { useMemo } from "react";
import {
  useGetDevicesQuery,
  useGetShipmentsQuery,
} from "../../api/coldlineApi";
import Card from "../../components/ui/Card";
import Pill from "../../components/ui/Pill";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import Banner from "../../components/ui/Banner";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../auth/authSlice";
import { freeDevices, shipmentUsing } from "../shipments/shipmentUtils";
import ThresholdCard from "../thresholds/ThresholdCard";
import AuditLog from "../audit/AuditLog";
import useDialog from "../dialogs/useDialog";
import DeviceDialogs from "./DeviceDialogs";

/**
 * DevicesPage — reproduces viewDevices() from coldline_prototype.html
 * (lines 1003-1033): registered devices table, fleet band card, offline
 * warning, and the audit log.
 */
export default function DevicesPage() {
  const isAdmin = useAppSelector(selectIsAdmin);
  const { dialog, open, close } = useDialog();

  const { data: devices = [] } = useGetDevicesQuery();
  const { data: shipments = [] } = useGetShipmentsQuery();

  const spare = useMemo(
    () => freeDevices(shipments, devices).length,
    [shipments, devices],
  );
  const offline = useMemo(() => devices.filter((d) => !d.online), [devices]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Devices table */}
        <Card
          title="Registered devices"
          cardsub={`${devices.length} registered · ${spare} unassigned`}
          actions={
            isAdmin ? (
              <Button size="sm" onClick={() => open("registerDevice")}>
                Register device
              </Button>
            ) : undefined
          }
        >
          {devices.length > 0 ? (
            <>
              <table className="mt-3.5 w-full border-collapse">
                <thead>
                  <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
                    <th className="pb-2.5 border-b border-line font-bold">
                      DEVICE ID
                    </th>
                    <th className="pb-2.5 border-b border-line font-bold">
                      SHIPMENT
                    </th>
                    <th className="hidden pb-2.5 border-b border-line font-bold md:table-cell">
                      FIRMWARE
                    </th>
                    <th className="pb-2.5 border-b border-line font-bold">
                      BATTERY
                    </th>
                    <th className="hidden pb-2.5 border-b border-line font-bold md:table-cell">
                      STATUS
                    </th>
                    {isAdmin && (
                      <th className="pb-2.5 border-b border-line font-bold"></th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {devices.map((d) => {
                    const owner = shipmentUsing(shipments, d.id);
                    return (
                      <tr key={d.id} className="text-[13px]">
                        <td className="border-b border-line py-[11px] font-mono font-bold text-text">
                          {d.id}
                        </td>
                        <td className="border-b border-line py-[11px] font-mono">
                          {owner ? (
                            owner.id
                          ) : (
                            <span className="text-faint">unassigned</span>
                          )}
                        </td>
                        <td className="hidden border-b border-line py-[11px] font-mono text-muted md:table-cell">
                          {d.fw}
                        </td>
                        <td className="border-b border-line py-[11px] font-mono">
                          <b
                            className={d.batt < 25 ? "text-warn" : "text-text"}
                          >
                            {d.batt}%
                          </b>
                        </td>
                        <td className="hidden border-b border-line py-[11px] md:table-cell">
                          <Pill variant={d.online ? "safe" : "warn"}>
                            {d.online ? "REPORTING" : "OFFLINE"}
                          </Pill>
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap border-b border-line py-[11px] text-right">
                            <button
                              type="button"
                              onClick={() => open("editDevice", d.id)}
                              className="px-0.5 text-[12px] font-semibold text-steel hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => open("deleteDevice", d.id)}
                              className="ml-2.5 px-0.5 text-[12px] font-semibold text-crit hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {offline.length > 0 && (
                <Banner
                  variant="warn"
                  className="mt-4"
                  title={`${offline.map((d) => d.id).join(", ")} not reporting`}
                  body="Check the vehicle before the next run. Shipments bound to these devices show no live temperature."
                />
              )}
            </>
          ) : (
            <EmptyState
              className="mt-4"
              title="No devices registered"
              body="Register a Raspberry Pi to give shipments a telemetry source."
              action={
                isAdmin
                  ? {
                      label: "Register the first device",
                      onClick: () => open("registerDevice"),
                    }
                  : undefined
              }
            />
          )}
        </Card>

        {/* Fleet band */}
        <ThresholdCard />
      </div>

      <AuditLog />
      <DeviceDialogs dialog={dialog} onClose={close} />
    </div>
  );
}
