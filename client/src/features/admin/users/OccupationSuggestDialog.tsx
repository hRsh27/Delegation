import { useMemo, useState } from 'react';
import { BriefcaseBusiness, CheckCircle2, ListChecks } from 'lucide-react';
import { Avatar, Button, Combobox, EmptyState, InlineError, Modal, Skeleton, type ComboboxOption } from '../../../components';
import type { AdminUser } from '../../../api/admin';
import { useOccupationSuggestionsQuery, useSetOccupationsMutation } from '../hook';
import { groupBySuggestion, occupationBatches, type PersonToSet } from './occupationPlan';
import { BULK_LIMIT, fullName, peopleCount, type DepartmentNameOf } from './userDisplay';

interface OccupationSuggestDialogProps {
  users: readonly AdminUser[];
  occupations: readonly string[];
  departmentNameOf: DepartmentNameOf;
  storeNames: ReadonlyMap<string, string>;
  /** People who can't have an occupation yet, because they have no department. */
  withoutDepartment: number;
  onClose: () => void;
}

interface PersonLineProps {
  person: PersonToSet;
  place: string;
  value: string;
  options: ComboboxOption[];
  disabled: boolean;
  onChange: (occupation: string) => void;
}

const PersonLine = ({ person: { user, checklists }, place, value, options, disabled, onChange }: PersonLineProps) => {
  const name = fullName(user);
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border/60 bg-surface p-3 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Avatar name={name} src={user.avatarUrl} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="t-card break-words font-display font-semibold text-text">{name}</span>
          {place && <span className="t-meta text-text-muted">{place}</span>}
          {checklists.length > 0 && (
            <span className="flex items-start gap-1.5 t-meta text-text-secondary">
              <ListChecks className="mt-0.5 size-3.5 shrink-0 text-text-muted" aria-hidden />
              <span className="sr-only">Fills: </span>
              <span className="min-w-0 line-clamp-2 break-words">{checklists.join(', ')}</span>
            </span>
          )}
        </div>
      </div>
      <div className="w-full shrink-0 sm:w-52">
        <Combobox
          label={`What does ${name} do?`}
          value={value}
          onChange={onChange}
          options={options}
          emptyOptionLabel="Not set"
          disabled={disabled}
          searchable
          searchPlaceholder="Search or type a new one"
          onCreateNew={onChange}
          createNewLabel="Add"
          createFromTyped
        />
      </div>
    </li>
  );
};

const LoadingLines = () => (
  <div className="flex flex-col gap-2" role="status" aria-label="Reading the checklists">
    {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
  </div>
);

/** Everyone without an occupation, with the one their checklists point to already chosen. Nothing is saved until Save. */
export const OccupationSuggestDialog = ({ users, occupations, departmentNameOf, storeNames, withoutDepartment, onClose }: OccupationSuggestDialogProps) => {
  const { data: suggestions, isPending, isError, refetch } = useOccupationSuggestionsQuery();
  const saveMut = useSetOccupationsMutation();
  const [changed, setChanged] = useState<ReadonlyMap<string, string>>(() => new Map());

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const groups = useMemo(() => groupBySuggestion(suggestions ?? [], usersById), [suggestions, usersById]);
  const people = groups.flatMap((g) => g.people);
  const choiceOf = ({ user, suggested }: PersonToSet) => changed.get(user.id) ?? suggested ?? '';
  const chosen = people.map((p) => ({ id: p.user.id, occupation: choiceOf(p) }));
  const ready = chosen.filter((c) => c.occupation).length;

  const options = useMemo(() => {
    const names = new Map([...occupations, ...groups.flatMap((g) => g.suggested ?? []), ...changed.values()].filter(Boolean).map((name) => [name.toLowerCase(), name]));
    return [...names.values()].sort((a, b) => a.localeCompare(b)).map((name) => ({ value: name, label: name }));
  }, [occupations, groups, changed]);

  const choose = (id: string, occupation: string) => {
    const known = options.find((o) => o.value.toLowerCase() === occupation.toLowerCase());
    setChanged((prev) => new Map(prev).set(id, known?.value ?? occupation));
  };
  const placeOf = (user: AdminUser) => [departmentNameOf(user), user.storeId && storeNames.get(user.storeId)].filter(Boolean).join(' · ');

  const renderBody = () => {
    if (isPending) return <LoadingLines />;
    if (isError) return <InlineError message="We couldn’t read the checklists just now. Check your connection and try again." onRetry={() => refetch()} />;
    if (people.length === 0) return <EmptyState icon={CheckCircle2} tone="success" title="Everyone has an occupation" />;
    return groups.map(({ suggested, people: inGroup }) => (
      <section key={suggested ?? ''} className="flex flex-col gap-2">
        <h3 className="flex items-baseline gap-2 t-card font-display font-bold text-text">
          {suggested ?? 'Choose for these people'}
          <span className="t-meta font-medium tabular-nums text-text-muted">{inGroup.length}</span>
        </h3>
        <ul className="flex flex-col gap-2">
          {inGroup.map((person) => (
            <PersonLine
              key={person.user.id}
              person={person}
              place={placeOf(person.user)}
              value={choiceOf(person)}
              options={options}
              disabled={saveMut.isPending}
              onChange={(occupation) => choose(person.user.id, occupation)}
            />
          ))}
        </ul>
      </section>
    ));
  };

  return (
    <Modal
      open
      onClose={onClose}
      dirty={changed.size > 0}
      size="xl"
      icon={<BriefcaseBusiness className="size-5" />}
      title="Set occupations"
      description="Picked from the checklists each person fills. Change any that are wrong, then save."
      contentClassName="h-[90dvh] sm:h-[min(90dvh,48rem)]"
      bodyClassName="gap-4"
      footer={(
        <Button
          onClick={() => saveMut.mutate(occupationBatches(chosen, BULK_LIMIT), { onSuccess: onClose })}
          disabled={ready === 0}
          isLoading={saveMut.isPending}
          className="max-sm:h-11 max-sm:w-full"
        >
          {ready ? `Save ${peopleCount(ready)}` : 'Save'}
        </Button>
      )}
    >
      {renderBody()}
      {withoutDepartment > 0 && !isPending && (
        <p className="t-meta text-text-muted">{peopleCount(withoutDepartment)} {withoutDepartment === 1 ? 'is' : 'are'} not shown, because they need a department first.</p>
      )}
    </Modal>
  );
};
