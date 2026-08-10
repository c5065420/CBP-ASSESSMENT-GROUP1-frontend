import { useGetUsersQuery } from "../../api/coldlineApi";
import { useAppSelector } from "../../app/hooks";
import { selectCurrentUser } from "../auth/authSlice";
import AuditLog from "../audit/AuditLog";
import Banner from "../../components/ui/Banner";
import Card from "../../components/ui/Card";
import Pill from "../../components/ui/Pill";
import useDialog from "../dialogs/useDialog";
import ChangeRoleDialog from "./dialogs/ChangeRoleDialog";

/**
 * UsersPage — reproduces viewUsers() from coldline_prototype.html
 * (lines 1118-1139): users & roles table with the YOU pill, single-admin
 * warning banner, last-admin guard on Change role, then the AuditLog card.
 */
export default function UsersPage() {
  const currentUser = useAppSelector(selectCurrentUser);
  const { data: users = [] } = useGetUsersQuery();
  const { dialog, open, close } = useDialog();

  const adminCount = users.filter((u) => u.role === "Admin").length;

  return (
    <div className="space-y-5">
      <Card
        title="Users & roles"
        cardsub="Admins manage shipments, devices and the fleet band, and can send actuation commands. Users view only."
        actions={
          <Pill variant={adminCount === 1 ? "warn" : "safe"}>
            {adminCount} ADMIN{adminCount === 1 ? "" : "S"}
          </Pill>
        }
      >
        {adminCount === 1 && (
          <Banner
            variant="warn"
            className="mt-4"
            title="Only one Admin account"
            body="If this account is demoted or lost, nobody can manage devices, thresholds or actuation. Promote a second Admin."
          />
        )}

        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="border-b border-line pb-2.5 font-bold">
                USERNAME
              </th>
              <th className="border-b border-line pb-2.5 font-bold">NAME</th>
              <th className="border-b border-line pb-2.5 font-bold">ROLE</th>
              <th className="border-b border-line pb-2.5 font-bold"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const self = user.u === currentUser;
              const onlyAdmin = user.role === "Admin" && adminCount === 1;
              return (
                <tr key={user.u} className="text-[13px]">
                  <td className="border-b border-line py-[11px] font-mono">
                    <b className="text-text">{user.u}</b>
                    {self && (
                      <Pill variant="idle" className="ml-1.5">
                        YOU
                      </Pill>
                    )}
                  </td>
                  <td className="border-b border-line py-[11px] text-text">
                    {user.name}
                  </td>
                  <td className="border-b border-line py-[11px]">
                    <Pill variant={user.role === "Admin" ? "safe" : "warn"}>
                      {user.role.toUpperCase()}
                    </Pill>
                  </td>
                  <td className="border-b border-line py-[11px] text-right">
                    <button
                      type="button"
                      disabled={onlyAdmin}
                      title={
                        onlyAdmin
                          ? "The last Admin cannot be demoted"
                          : undefined
                      }
                      onClick={() => open("changeRole", user.u)}
                      className="text-[12px] font-semibold text-steel hover:underline disabled:cursor-not-allowed disabled:text-faint disabled:hover:no-underline"
                    >
                      Change role
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <AuditLog />
      <ChangeRoleDialog dialog={dialog} onClose={close} />
    </div>
  );
}
