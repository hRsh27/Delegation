import { useState } from 'react';
import { Mail, Phone, Smartphone } from 'lucide-react';
import { Avatar } from '../../../components';
import type { AdminUser, UserPresence } from '../../../api/admin';
import type { ExplorerRow } from '../../../api/scores';
import { useAuth } from '../../../context/AuthContext';
import { resolveAvatarUrl } from '../../../lib/uploadsBase';
import { shareAppLink } from '../../../lib/installPrompt';
import { useCustomRoleNames } from '../customRoles/useCustomRoleNames';
import { DetailSheet } from '../directory/phone/DetailSheet';
import { DirectoryRow } from '../directory/phone/DirectoryRow';
import { scoreFact, type ScoreWindow } from '../directory/phone/facts';
import { presenceLabel } from '../presenceDisplay';
import { ROLE_META } from '../roleBadge';
import { UserActionsMenu, type UserActionHandlers } from './UserActionsMenu';
import { deactivatedLabel, fullName, whatsAppAppLink } from './userDisplay';

interface UserPhoneRowsProps extends UserActionHandlers {
  users: readonly AdminUser[];
  departmentNames: ReadonlyMap<string, string>;
  storeNames: ReadonlyMap<string, string>;
  presenceById: ReadonlyMap<string, UserPresence>;
  scoreById: ReadonlyMap<string, ExplorerRow> | undefined;
  scoreWindow: ScoreWindow;
  busyId: string | null;
  selfId?: string;
  /** Under a department heading the department would only repeat it. */
  hideDepartment?: boolean;
}

const CONTACT =
  'flex min-h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-border bg-surface px-1 t-meta font-display font-semibold text-primary-700 outline-none transition-colors duration-150 hover:bg-surface-hover active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300';

const ContactRow = ({ user }: { user: AdminUser }) => (
  <div className="flex gap-2">
    {user.phone && <a href={`tel:${user.phone}`} className={CONTACT}><Phone size={18} aria-hidden="true" />Call</a>}
    {user.isActive && (user.phone ? (
      <a href={whatsAppAppLink(user.phone, user.firstName)} target="_blank" rel="noopener noreferrer" className={CONTACT}>
        <Smartphone size={18} aria-hidden="true" />Send app link
      </a>
    ) : (
      <button type="button" onClick={() => void shareAppLink()} className={CONTACT}><Smartphone size={18} aria-hidden="true" />Share app link</button>
    ))}
    <a href={`mailto:${user.email}`} className={CONTACT}><Mail size={18} aria-hidden="true" />Email</a>
  </div>
);

export const UserPhoneRows = ({
  users, departmentNames, storeNames, presenceById, scoreById, scoreWindow, busyId, selfId, hideDepartment = false, ...actions
}: UserPhoneRowsProps) => {
  const { user: me } = useAuth();
  const customRoleNames = useCustomRoleNames();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = users.find((u) => u.id === openId);
  const close = () => setOpenId(null);

  const roleOf = (u: AdminUser) => (u.customRoleId && customRoleNames.get(u.customRoleId)) || ROLE_META[u.role].label;
  const departmentOf = (u: AdminUser) => (u.departmentId && departmentNames.get(u.departmentId)) || 'No department';
  const storeOf = (u: AdminUser) => (u.storeId && storeNames.get(u.storeId)) || 'No store';
  const canEdit = (u: AdminUser) => !(me?.role === 'PC' && (u.role === 'ADMIN' || u.role === 'OWNER'));

  const thenClose = (run: (u: AdminUser) => void) => (u: AdminUser) => { close(); run(u); };
  const sheetActions: UserActionHandlers = {
    onEdit: thenClose(actions.onEdit),
    onResetPassword: thenClose(actions.onResetPassword),
    onDeactivate: thenClose(actions.onDeactivate),
    onReactivate: thenClose(actions.onReactivate),
    onDelete: thenClose(actions.onDelete),
  };

  return (
    <>
      <ul className="flex flex-col">
        {users.map((u) => (
          <DirectoryRow
            key={u.id}
            title={fullName(u)}
            line={[!u.isActive && 'Deactivated', roleOf(u), !hideDepartment && departmentOf(u), storeOf(u)].filter(Boolean).join(' · ')}
            muted={!u.isActive}
            busy={busyId === u.id}
            lead={<Avatar name={fullName(u)} src={resolveAvatarUrl(u.avatarUrl)} size="md" online={presenceById.get(u.id)?.online} />}
            onOpen={() => setOpenId(u.id)}
          />
        ))}
      </ul>
      {open && (
        <DetailSheet
          title={fullName(open)}
          line={[roleOf(open), open.isActive ? presenceLabel(presenceById.get(open.id)) : deactivatedLabel(open)].filter(Boolean).join(' · ')}
          lead={<Avatar name={fullName(open)} src={resolveAvatarUrl(open.avatarUrl)} size="lg" online={presenceById.get(open.id)?.online} />}
          menu={<UserActionsMenu user={open} isBusy={busyId === open.id} isSelf={open.id === selfId} {...sheetActions} />}
          facts={[
            { label: 'Department', value: departmentOf(open) },
            { label: 'Store', value: storeOf(open) },
            { label: 'Employee ID', value: open.employeeId || 'Not given' },
            ...(open.phone ? [{ label: 'Phone', value: open.phone }] : []),
            { label: 'Email', value: open.email },
            scoreFact('person', open.id, fullName(open), scoreById?.get(open.id), scoreWindow),
          ]}
          onEdit={canEdit(open) ? () => sheetActions.onEdit(open) : undefined}
          onClose={close}
        >
          <ContactRow user={open} />
        </DetailSheet>
      )}
    </>
  );
};
