import { useState } from "react";
import {
  useDeleteUserMutation,
  useGetUsersQuery,
  useUpdateUserRoleMutation,
} from "../../api/coldlineApi";
import { formError } from "../../api/errors";
import { useAppSelector } from "../../app/hooks";
import { selectCurrentUser } from "../auth/authSlice";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import Pill from "../../components/ui/Pill";
import { useToast } from "../../components/ui/toastContext";
import type { AppUser, Role } from "../../api/types";

function fmt(iso: string): string {
  return new Date(iso).toLocaleDateString();
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M4 6h12M8 6V4.5A1.5 1.5 0 0 1 9.5 3h1A1.5 1.5 0 0 1 12 4.5V6m-6.5 0 .6 9.4A1.5 1.5 0 0 0 7.6 17h4.8a1.5 1.5 0 0 0 1.5-1.6L14.5 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function UsersPage() {
  const { notify: toast } = useToast();
  const currentUsername = useAppSelector(selectCurrentUser);
  const { data: users = [], isLoading } = useGetUsersQuery();
  const [updateRole] = useUpdateUserRoleMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();
  const [pendingDelete, setPendingDelete] = useState<AppUser | null>(null);

  const handleRoleChange = async (user: AppUser, role: Role) => {
    if (role === user.role) return;
    try {
      await updateRole({ id: user.id, role }).unwrap();
      toast("Role updated", `${user.username} is now ${role}.`, "ok");
    } catch (err) {
      toast(
        "Could not update role",
        formError(err, "Please try again."),
        "err",
      );
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    const { id, username } = pendingDelete;
    try {
      await deleteUser(id).unwrap();
      toast("User deleted", `${username} has been removed.`, "ok");
    } catch (err) {
      toast("Could not delete user", formError(err, "Please try again."), "err");
    } finally {
      setPendingDelete(null);
    }
  };

  if (isLoading) {
    return (
      <Card title="Users">
        <p className="mt-2 text-[13px] text-muted">Loading…</p>
      </Card>
    );
  }

  return (
    <Card
      title="Users"
      cardsub={`${users.length} account${users.length === 1 ? "" : "s"} · Admins see everything, Users can't open Commands or Thresholds`}
    >
      {users.length > 0 ? (
        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-2.5 font-bold">USERNAME</th>
              <th className="border-b border-line pb-2.5 font-bold">EMAIL</th>
              <th className="border-b border-line pb-2.5 font-bold">JOINED</th>
              <th className="border-b border-line pb-2.5 font-bold">ROLE</th>
              <th className="border-b border-line pb-2.5 font-bold" />
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelf = user.username === currentUsername;
              const locked = isSelf || user.is_superuser;
              return (
                <tr key={user.id} className="text-[13px]">
                  <td className="border-b border-line py-[11px] font-mono font-bold">
                    {user.username}
                    {isSelf && (
                      <span className="ml-2 font-sans text-[10.5px] font-normal text-muted">
                        (you)
                      </span>
                    )}
                  </td>
                  <td className="border-b border-line py-[11px] text-muted">
                    {user.email || "—"}
                  </td>
                  <td className="border-b border-line py-[11px] font-mono text-muted">
                    {fmt(user.date_joined)}
                  </td>
                  <td className="border-b border-line py-[11px]">
                    {locked ? (
                      <Pill variant={user.role === "Admin" ? "safe" : "idle"}>
                        {user.role.toUpperCase()}
                      </Pill>
                    ) : (
                      <select
                        value={user.role}
                        onChange={(e) =>
                          handleRoleChange(user, e.target.value as Role)
                        }
                        className="h-8 rounded-[6px] border-[1.5px] border-line bg-surface px-2 text-[12.5px] text-text focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:outline-steel"
                      >
                        <option value="User">User</option>
                        <option value="Admin">Admin</option>
                      </select>
                    )}
                  </td>
                  <td className="border-b border-line py-[11px] text-right">
                    <button
                      type="button"
                      title={
                        locked
                          ? "This account can't be deleted here"
                          : `Delete ${user.username}`
                      }
                      disabled={locked}
                      onClick={() => setPendingDelete(user)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-crit hover:bg-crit-bg disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent"
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <EmptyState title="No users yet" className="mt-3.5" />
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this user?"
        body={
          pendingDelete && (
            <>
              This permanently deletes <b className="text-text">{pendingDelete.username}</b>'s
              account. This can't be undone.
            </>
          )
        }
        confirmLabel="Yes, delete"
        isConfirming={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </Card>
  );
}
