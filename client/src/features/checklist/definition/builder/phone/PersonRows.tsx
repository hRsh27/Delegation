import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Avatar, Button } from '../../../../../components';
import { PHONE_ICON_BUTTON } from '../../../../../components/iconButton';
import { resolveAvatarUrl } from '../../../../../lib/uploadsBase';
import { useAssignableUsersQuery, useDepartmentsQuery } from '../../../hook';

interface PersonRowsProps {
  ids: string[];
  label: string;
  onRemove: (id: string) => void;
}

const SHOWN_AT_FIRST = 4;

export const PersonRows = ({ ids, label, onRemove }: PersonRowsProps) => {
  const [showAll, setShowAll] = useState(false);
  const { data: users } = useAssignableUsersQuery();
  const { data: departments } = useDepartmentsQuery();
  const userById = useMemo(() => new Map((users ?? []).map((u) => [u.id, u])), [users]);
  const departmentName = useMemo(() => new Map((departments ?? []).map((d) => [d.id, d.name])), [departments]);
  if (ids.length === 0) return null;

  // Hiding a single row would take as much room as the button that brings it back.
  const visible = showAll || ids.length <= SHOWN_AT_FIRST + 1 ? ids : ids.slice(0, SHOWN_AT_FIRST);
  return (
    <div className="flex flex-col">
      <ul aria-label={label} className="flex flex-col divide-y divide-border/60">
        {visible.map((id) => {
          const user = userById.get(id);
          const name = user ? `${user.firstName} ${user.lastName ?? ''}`.trim() : 'Person';
          return (
            <li key={id} className="flex min-h-14 items-center gap-3 py-1">
              <Avatar name={name} src={resolveAvatarUrl(user?.avatarUrl)} size="sm" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 break-words t-card font-display font-semibold leading-snug text-text">{name}</span>
                <span className="t-meta text-text-muted">{(user?.departmentId && departmentName.get(user.departmentId)) || 'No department'}</span>
              </span>
              <button type="button" onClick={() => onRemove(id)} aria-label={`Remove ${name}`} className={`-mr-3 text-text-muted ${PHONE_ICON_BUTTON}`}>
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {visible.length < ids.length && (
        <Button variant="ghost" size="sm" onClick={() => setShowAll(true)} className="min-h-11 self-start">Show all {ids.length}</Button>
      )}
    </div>
  );
};
