import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  useChangeRoleMutation,
  useGetUsersQuery,
} from "../../../api/coldlineApi";
import type { Role } from "../../../api/types";
import Button from "../../../components/ui/Button";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import Field from "../../../components/ui/Field";
import Modal from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/toastContext";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import {
  selectCurrentUser,
  setRole as setAuthRole,
} from "../../auth/authSlice";
import type { DialogState } from "../../dialogs/useDialog";

interface ChangeRoleDialogProps {
  dialog: DialogState | null;
  onClose: () => void;
}

/**
 * ChangeRoleDialog — reproduces dlgChangeRole() from coldline_prototype.html
 * (lines 807-867): last-admin blocked state, role select with hints, the
 * self-demotion confirm flow, and an auth-slice update when the current
 * user's role changes.
 */
export default function ChangeRoleDialog({
  dialog,
  onClose,
}: ChangeRoleDialogProps) {
  const { notify: toast } = useToast();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const { data: users = [] } = useGetUsersQuery();
  const [changeRole] = useChangeRoleMutation();

  const [role, setRole] = useState<Role>("Admin");
  const [confirmSelfOpen, setConfirmSelfOpen] = useState(false);

  const target = useMemo(
    () => users.find((u) => u.u === dialog?.target),
    [users, dialog],
  );

  useEffect(() => {
    if (target) setRole(target.role);
  }, [target]);

  if (dialog === null) return null;

  const adminCount = users.filter((u) => u.role === "Admin").length;
  const isSelf = target?.u === currentUser;
  const lastAdmin = target?.role === "Admin" && adminCount === 1;

  const commit = async (nextRole: Role) => {
    if (!target || nextRole === target.role) return;
    try {
      await changeRole({ username: target.u, role: nextRole }).unwrap();
      toast(
        isSelf ? "Your role changed" : "Role updated",
        isSelf
          ? nextRole === "User"
            ? "You now have read-only access. Admin controls are hidden."
            : "You now have full Admin control."
          : `${target.name} is now ${nextRole}`,
        isSelf && nextRole === "User" ? "warn" : "ok",
      );
      if (isSelf) {
        dispatch(setAuthRole(nextRole));
      }
      onClose();
    } catch {
      toast("Role change failed", "Could not update the role.", "err");
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!target) return;
    if (role === target.role) {
      toast(
        "No change",
        "That is already this user's role. Pick a different one or cancel.",
        "warn",
      );
      return;
    }
    if (isSelf && role === "User") {
      setConfirmSelfOpen(true);
      return;
    }
    void commit(role);
  };

  if (lastAdmin) {
    return (
      <Modal
        open={Boolean(dialog)}
        onClose={onClose}
        title={`Change role — ${target?.name ?? ""}`}
        narrow
        footer={
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        }
      >
        <EmptyState
          title="This is the only Admin"
          body={`${target?.name} is the last account with Admin access. Demoting them would leave nobody able to manage devices, thresholds or actuation. Promote another user first.`}
        />
      </Modal>
    );
  }

  return (
    <>
      <Modal
        open={Boolean(dialog)}
        onClose={onClose}
        title={`Change role — ${target?.name ?? ""}`}
        subtitle={
          isSelf
            ? "This is your own account. Changing it takes effect immediately."
            : `Signed in as ${target?.u}. The change applies the next time they load the app.`
        }
        narrow
        footNote={`${adminCount} admin${adminCount > 1 ? "s" : ""} currently`}
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="role-dialog-form">
              Change role
            </Button>
          </>
        }
      >
        <form id="role-dialog-form" onSubmit={handleSubmit}>
          <Field
            as="select"
            label="Role"
            options={[
              { value: "Admin", label: "Admin — full control" },
              { value: "User", label: "User — read only" },
            ]}
            hint={
              <>
                <b>Admin</b> can create and delete shipments and devices, edit
                the fleet band and send actuation commands to hardware.
                <br />
                <b>User</b> can view telemetry and the breach log only.
              </>
            }
            selectProps={{
              value: role,
              onChange: (e) => setRole(e.target.value as Role),
            }}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmSelfOpen}
        onClose={() => setConfirmSelfOpen(false)}
        title="Remove your own Admin access?"
        confirmLabel="Yes, make me a User"
        danger
        footNote="You can sign back in as Admin"
        onConfirm={() => {
          setConfirmSelfOpen(false);
          void commit("User");
        }}
      >
        <p>You are about to demote your own account to User.</p>
        <p className="mt-3">
          Admin controls disappear straight away — no creating or deleting
          shipments and devices, no editing the fleet band, and no cooling relay
          commands.
        </p>
        <p className="mt-3">
          Another Admin would have to restore your access, or you can sign out
          and back in as Admin using the prototype role switch.
        </p>
      </ConfirmDialog>
    </>
  );
}
