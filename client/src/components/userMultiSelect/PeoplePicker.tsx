import { useState, type ReactNode } from 'react';
import { ChevronDown, Users } from 'lucide-react';
import { useAssignableUsersQuery } from '../../features/tickets/hook';
import type { AssignableUser } from '../../api/users';
import { cn } from '@/lib/utils';
import { Button } from '../button';
import { PickerShell } from '../dateTime/PickerShell';
import { PeopleChecklist, type PeopleGrouping } from './PeopleChecklist';
import { userLabel } from './people';
import { usePickedPeople } from './usePickedPeople';

interface PeoplePickerProps {
  /** Names the list, and heads the sheet on a phone. */
  title: string;
  storeIds?: string[];
  /** The people to list, when the caller already has them. Otherwise everyone the viewer can assign work to. */
  people?: AssignableUser[];
  departments: { id: string; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  everyoneLabel?: string;
  emptyHint?: ReactNode;
  /** How the list opens. Occupation needs at least one person who has one. */
  groupBy?: PeopleGrouping;
  /** Switches that change who is listed, under the search box. */
  tools?: ReactNode;
}

/** Taller than a plain list: names sit two to a row, under department headings. */
const LIST_HEIGHT = 420;

const NO_USERS: AssignableUser[] = [];

const pickedText = (count: number) => `${count} ${count === 1 ? 'person' : 'people'} picked`;

/** Pick many people from one field: a list by department that opens under it, or as a sheet on a phone. */
export const PeoplePicker = ({ title, storeIds, people, departments, selected, onChange, placeholder = 'Pick people', everyoneLabel = 'Everyone', emptyHint, groupBy = 'department', tools }: PeoplePickerProps) => {
  const [open, setOpen] = useState(false);
  const { data: assignable = NO_USERS, isLoading, isError, refetch } = useAssignableUsersQuery(undefined, undefined, storeIds, !people);
  const { picked, toggle, setPeople } = usePickedPeople(selected, onChange);
  const listed = people ?? assignable;
  const only = picked.size === 1 ? listed.find((u) => picked.has(u.id)) : undefined;

  return (
    <PickerShell
      bare
      list
      listHeight={LIST_HEIGHT}
      open={open}
      onOpenChange={setOpen}
      title={title}
      popoverClassName="min-w-72"
      sheetFooter={<Button onClick={() => setOpen(false)} className="h-11 w-full">{picked.size ? `Done, ${pickedText(picked.size)}` : 'Done'}</Button>}
      trigger={(
        <button type="button" className="field-box group flex cursor-pointer items-center gap-2 text-left">
          <Users size={16} className="shrink-0 text-text-muted" aria-hidden />
          <span className={cn('min-w-0 flex-1 truncate', !picked.size && 'text-text-muted')}>{only ? userLabel(only) : picked.size ? pickedText(picked.size) : placeholder}</span>
          <ChevronDown size={16} className="shrink-0 text-text-muted transition-transform duration-150 ease-out group-aria-expanded:rotate-180" aria-hidden />
        </button>
      )}
    >
      <PeopleChecklist
        people={listed}
        departments={departments}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        picked={picked}
        onToggle={toggle}
        onSetAll={setPeople}
        everyoneLabel={everyoneLabel}
        emptyHint={emptyHint}
        groupBy={groupBy}
        tools={tools}
      />
    </PickerShell>
  );
};
