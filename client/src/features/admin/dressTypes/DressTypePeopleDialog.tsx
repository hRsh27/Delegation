import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { Button, Modal, PeopleChecklist, SmoothShow, Switch } from '../../../components';
import { underName } from '../../../components/userMultiSelect/people';
import { usePickedPeople } from '../../../components/userMultiSelect/usePickedPeople';
import type { DressTypeOverview } from '../../../api/dressTypes';
import type { AssignableUser } from '../../../api/users';
import { useAssignableUsersQuery, useDepartmentsQuery, useStoresQuery } from '../../tickets/hook';
import { otherListsByPerson } from './dressTypeDisplay';
import { useChangeDressTypePeopleMutation } from './hook';

const NO_USERS: AssignableUser[] = [];

interface DressTypePeopleDialogProps {
  type: DressTypeOverview;
  types: readonly DressTypeOverview[];
  onClose: () => void;
}

/** Tick who is on a dress type. Saving changes its audits too, today's open one included. */
export const DressTypePeopleDialog = ({ type, types, onClose }: DressTypePeopleDialogProps) => {
  const { data: everyone = NO_USERS, isLoading, isError, refetch } = useAssignableUsersQuery();
  const { data: departments = [] } = useDepartmentsQuery();
  const { data: stores = [] } = useStoresQuery();
  const { mutate: save, isPending: saving } = useChangeDressTypePeopleMutation(type.name);

  const [onList] = useState<ReadonlySet<string>>(() => new Set(type.people.map((p) => p.id)));
  const [selected, setSelected] = useState(() => [...onList]);
  const [onlyHere, setOnlyHere] = useState(true);
  const { picked, toggle, setPeople } = usePickedPeople(selected, setSelected);

  const { storeIds } = type;
  const people = useMemo(
    () => (storeIds ? everyone.filter((u) => onList.has(u.id) || (u.storeId && storeIds.includes(u.storeId))) : everyone),
    [everyone, storeIds, onList],
  );
  const pinned = useMemo(() => ({ label: 'On this list now', ids: onList }), [onList]);
  const otherLists = useMemo(() => otherListsByPerson(type, types), [type, types]);
  const storeNames = new Map(stores.map((s) => [s.id, s.name]));
  const manyStores = new Set(people.map((u) => u.storeId)).size > 1;
  const detailOf = (u: AssignableUser) => {
    const other = otherLists.get(u.id);
    return underName(other && `In ${other}`, manyStores && storeNames.get(u.storeId ?? ''));
  };

  const join = [...picked].filter((id) => !onList.has(id));
  const leave = [...onList].filter((id) => !picked.has(id));
  const changes = join.length + leave.length;
  const moving = join.filter((id) => otherLists.has(id)).length;
  const summary = [join.length > 0 && `${join.length} to add`, leave.length > 0 && `${leave.length} to take off`].filter(Boolean).join(', ');

  return (
    <Modal
      open
      onClose={onClose}
      dirty={changes > 0 && !saving}
      size="xl"
      icon={<Users className="size-5" aria-hidden />}
      title={`People in ${type.name}`}
      description="Tick who is checked on this list."
      contentClassName="h-[90dvh] sm:h-[min(90dvh,44rem)]"
      bodyClassName="gap-3 overflow-hidden"
      footer={(
        <div className="flex w-full items-center justify-between gap-3">
          <span className="min-w-0 t-meta tabular-nums text-text-muted" aria-live="polite">{summary || `${picked.size} on this list`}</span>
          <Button onClick={() => save({ id: type.id, join, leave, onlyHere }, { onSuccess: onClose })} disabled={changes === 0} isLoading={saving} className="shrink-0 max-sm:h-11">
            Save people
          </Button>
        </div>
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <PeopleChecklist
          people={people}
          departments={departments}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          picked={picked}
          onToggle={toggle}
          onSetAll={setPeople}
          groupBy="occupation"
          pinned={pinned}
          detailOf={detailOf}
        />
      </div>
      <SmoothShow show={moving > 0} className="shrink-0">
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-border/60 pt-3">
          <span className="flex min-w-0 flex-col">
            <span className="t-label">Take them off their other list</span>
            <span className="t-meta text-text-muted">{moving === 1 ? '1 person you added is' : `${moving} people you added are`} on another list of the same audit.</span>
          </span>
          <Switch checked={onlyHere} onChange={setOnlyHere} aria-label="Take them off their other list" />
        </label>
      </SmoothShow>
    </Modal>
  );
};
