import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { BriefcaseBusiness, CheckCircle2, FileSpreadsheet, ListChecks } from 'lucide-react';
import { Avatar, Button, Combobox, EmptyState, InlineError, Modal, Skeleton, type ComboboxOption } from '../../../components';
import { SHEET_FILES, isAcceptedFile } from '../../../components/importDialog/importFile';
import type { AdminUser, OccupationFileRow } from '../../../api/admin';
import { useOccupationSuggestionsQuery, useReadOccupationFilesMutation, useSetOccupationsMutation } from '../hook';
import { matchDesignations } from './designationMatch';
import { occupationGroups, type PersonToSet } from './occupationPlan';
import { fullName, peopleCount, type DepartmentNameOf } from './userDisplay';

interface OccupationSuggestDialogProps {
  /** Everyone whose occupation the viewer can set. */
  people: readonly AdminUser[];
  occupations: readonly string[];
  occupationNames: ReadonlyMap<string, string>;
  departmentNameOf: DepartmentNameOf;
  storeNames: ReadonlyMap<string, string>;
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

const PersonLine = ({ person: { user, checklists, found }, place, value, options, disabled, onChange }: PersonLineProps) => {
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
          {found.length > 0 && (
            <span className="flex items-start gap-1.5 t-meta text-text-secondary">
              <FileSpreadsheet className="mt-0.5 size-3.5 shrink-0 text-text-muted" aria-hidden />
              <span className="sr-only">In your list: </span>
              <span className="min-w-0 break-words">{found.map((f) => (f.name ? `${f.name}: ${f.occupation}` : f.occupation)).join(' or ')}</span>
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

interface StaffListRowProps {
  fileCount: number;
  found: number;
  reading: boolean;
  onFiles: (files: File[]) => void;
}

const StaffListRow = ({ fileCount, found, reading, onFiles }: StaffListRowProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-surface-hover/40 py-2 pl-3 pr-2">
      <p className="min-w-0 flex-1 text-sm text-text-secondary" aria-live="polite">
        {fileCount === 0 ? 'Have a staff list with designations?' : (
          <><span className="font-semibold tabular-nums text-text">{peopleCount(found)}</span> found in {fileCount} {fileCount === 1 ? 'file' : 'files'}</>
        )}
      </p>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={SHEET_FILES.join(',')}
        aria-label="Staff list files"
        className="hidden"
        onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }}
      />
      <Button variant="outline" size="sm" isLoading={reading} onClick={() => inputRef.current?.click()} className="shrink-0 pointer-coarse:h-11">
        {fileCount === 0 ? 'Choose files' : 'Add a file'}
      </Button>
    </div>
  );
};

/** Everyone without an occupation, with the one their checklists or a staff list point to already chosen. Nothing is saved until Save. */
export const OccupationSuggestDialog = ({ people, occupations, occupationNames, departmentNameOf, storeNames, onClose }: OccupationSuggestDialogProps) => {
  const { data: suggestions, isPending, isError, refetch } = useOccupationSuggestionsQuery();
  const readMut = useReadOccupationFilesMutation();
  const saveMut = useSetOccupationsMutation();
  const [changed, setChanged] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [files, setFiles] = useState<ReadonlyMap<string, OccupationFileRow[]>>(() => new Map());

  const staffList = useMemo(() => (files.size ? matchDesignations([...files.values()], people) : null), [files, people]);
  const groups = useMemo(
    () => occupationGroups({ people, suggestions: suggestions ?? [], occupationNames, matches: staffList?.matches ?? null }),
    [people, suggestions, occupationNames, staffList],
  );
  // One spelling for each occupation, the one already in use first.
  const spelling = useMemo(() => {
    const names = new Map<string, string>();
    for (const name of [...occupations, ...groups.flatMap((g) => g.people.map((p) => p.suggested ?? '')), ...(staffList ? [...staffList.matches.values()].flatMap((m) => m.found.map((f) => f.occupation)) : []), ...changed.values()]) {
      if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
    }
    return names;
  }, [occupations, groups, staffList, changed]);
  const options = useMemo(() => [...spelling.values()].sort((a, b) => a.localeCompare(b)).map((name) => ({ value: name, label: name })), [spelling]);

  const choiceOf = ({ user, suggested }: PersonToSet) => {
    const choice = changed.get(user.id) ?? suggested ?? '';
    return spelling.get(choice.toLowerCase()) ?? choice;
  };
  const toSave = groups.flatMap((g) => g.people)
    .map((p) => ({ id: p.user.id, occupation: choiceOf(p), current: occupationNames.get(p.user.occupationId ?? '') ?? '' }))
    .filter((p) => p.occupation && p.occupation.toLowerCase() !== p.current.toLowerCase());
  const withoutDepartment = people.filter((u) => !u.departmentId && !u.occupationId).length;
  const placeOf = (user: AdminUser) => [departmentNameOf(user), user.storeId && storeNames.get(user.storeId)].filter(Boolean).join(' · ');

  const readFiles = (chosen: File[]) => {
    const readable = chosen.filter((file) => isAcceptedFile(file.name, SHEET_FILES));
    if (readable.length < chosen.length) toast.error('Use a CSV or Excel file.');
    if (!readable.length) return;
    readMut.mutate(readable, {
      onSuccess: (rows) => setFiles((prev) => new Map([...prev, ...readable.map((file, i) => [file.name, rows[i] ?? []] as const)])),
    });
  };

  const renderBody = () => {
    if (isPending) return <LoadingLines />;
    if (isError) return <InlineError message="We couldn’t read the checklists just now. Check your connection and try again." onRetry={() => refetch()} />;
    if (groups.length === 0) return <EmptyState icon={CheckCircle2} tone="success" title="Everyone has an occupation" />;
    return groups.map(({ kind, title, people: inGroup }) => (
      <section key={`${kind}:${title}`} className="flex flex-col gap-2">
        <h3 className="flex items-baseline gap-2 t-card font-display font-bold text-text">
          {kind === 'known' ? spelling.get(title.toLowerCase()) ?? title : title}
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
              onChange={(occupation) => setChanged((prev) => new Map(prev).set(person.user.id, occupation))}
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
      dirty={changed.size > 0 || files.size > 0}
      size="xl"
      icon={<BriefcaseBusiness className="size-5" />}
      title="Set occupations"
      description="Picked from the checklists each person fills. Change any that are wrong, then save."
      hideDescriptionOnPhone
      contentClassName="h-[90dvh] sm:h-[min(90dvh,48rem)]"
      bodyClassName="gap-4"
      footer={(
        <Button
          onClick={() => saveMut.mutate(toSave.map(({ id, occupation }) => ({ id, occupation })), { onSuccess: onClose })}
          disabled={toSave.length === 0}
          isLoading={saveMut.isPending}
          className="max-sm:h-11 max-sm:w-full"
        >
          {toSave.length ? `Save ${peopleCount(toSave.length)}` : 'Save'}
        </Button>
      )}
    >
      <StaffListRow fileCount={files.size} found={staffList?.matches.size ?? 0} reading={readMut.isPending} onFiles={readFiles} />
      {renderBody()}
      {!isPending && withoutDepartment > 0 && (
        <p className="t-meta text-text-muted">{peopleCount(withoutDepartment)} {withoutDepartment === 1 ? 'is' : 'are'} not shown, because they need a department first.</p>
      )}
      {staffList && staffList.notInApp.length > 0 && (
        <p className="t-meta text-text-muted">
          <span className="font-semibold text-text-secondary">In your list but not found in the app ({staffList.notInApp.length}):</span> {staffList.notInApp.join(', ')}
        </p>
      )}
    </Modal>
  );
};
