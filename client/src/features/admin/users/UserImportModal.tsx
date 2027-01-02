import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../../../components';
import { ImportModal, ImportResult, ImportUpload, StepFooter } from '../../../components/importDialog';
import { reducedMotion } from '../../../lib/reducedMotion';
import type { AdminUser, ImportRole, UserImportPreview, UserImportResult, UserImportRow as FileRow } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import type { Store } from '../../../api/stores';
import { DepartmentForm } from '../department/DepartmentForm';
import { useOccupationNames } from '../department/useOccupationNames';
import { useImportUsersMutation, useUserImportPreviewMutation } from '../hook';
import { StoreForm } from '../store/StoreForm';
import { PasswordToCopy } from './PasswordPanels';
import { generatePassword, passwordProblem } from './passwordTools';
import { UserImportAccess } from './UserImportAccess';
import { UserImportDepartments, type PlacedGroup } from './UserImportDepartments';
import { UserImportPeople } from './UserImportPeople';
import { UserImportReview, type ReviewLine } from './UserImportReview';
import { UserImportStores } from './UserImportStores';
import { fullName, peopleCount } from './userDisplay';
import { ROLE_LABEL } from './userImportDisplay';
import { IMPORT_COLUMNS, downloadPeopleSheet, downloadTemplate } from './userImportSheet';
import {
  NO_STORE, alreadyInApp, byStore, designationGroups, groupKeyOf, guessDepartment, guessStore, guessStoreNamed, importSummary, matchedGroups, nextAfter, pickedByAll, placeStatus,
  planRow, storeNameOf, type LikelySame, type PlannedRow, type RowAction, type SignIn,
} from './userImportPlan';

interface UserImportModalProps {
  /** Everyone in the app, to tell who in the file is new. */
  people: readonly AdminUser[];
  departments: readonly Department[];
  stores: readonly Store[];
  onClose: () => void;
}

type Planned = PlannedRow<AdminUser>;
type Loaded = Omit<UserImportPreview, 'rows'> & {
  rows: Planned[];
  same: ReadonlyMap<number, LikelySame<AdminUser>>;
  fileName: string;
  /** The store of people the file gives none for. */
  store: string;
};

const STEPS = ['People', 'Stores', 'Departments', 'Access', 'Review'] as const;
type Step = (typeof STEPS)[number];

/** Where a step still needs an answer, and how the button says so. */
interface Gap {
  note: string;
  asks: readonly string[];
}

const GENDER_WORD = { FEMALE: 'Female', MALE: 'Male' } as const;
const withEntries = <K, V>(map: ReadonlyMap<K, V>, entries: readonly (readonly [K, V])[]): ReadonlyMap<K, V> => new Map([...map, ...entries]);
/** The ones just made here are in the list at once, before it has loaded again. */
const withNew = <T extends { id: string }>(list: readonly T[], made: readonly T[]): T[] => [...list, ...made.filter((m) => !list.some((l) => l.id === m.id))];

/** Brings the row to the middle of the popup and puts the cursor on its field. */
const showAsk = (ask: string) => {
  const row = document.querySelector<HTMLElement>(`[data-ask="${CSS.escape(ask)}"]`);
  row?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  row?.querySelector<HTMLElement>('.field-box')?.focus({ preventScroll: true });
};

export const UserImportModal = ({ people, departments: savedDepartments, stores: savedStores, onClose }: UserImportModalProps) => {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [step, setStep] = useState<Step>('People');
  const [asked, setAsked] = useState<string | null>(null);
  const [result, setResult] = useState<UserImportResult | null>(null);
  const [storeOfText, setStoreOfText] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [departmentOf, setDepartmentOf] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [accessOf, setAccessOf] = useState<ReadonlyMap<number, ImportRole>>(() => new Map());
  const [newStores, setNewStores] = useState<readonly Store[]>([]);
  const [newDepartments, setNewDepartments] = useState<readonly Department[]>([]);
  const [creatingStore, setCreatingStore] = useState<{ text: string; name: string } | null>(null);
  const [creatingDepartment, setCreatingDepartment] = useState<{ groups: readonly PlacedGroup[]; name: string; onCreated: () => void } | null>(null);
  const [signIn, setSignIn] = useState<SignIn>('password');
  const [password, setPassword] = useState(generatePassword);
  const occupationNames = useOccupationNames();
  const previewMut = useUserImportPreviewMutation();
  const importMut = useImportUsersMutation();

  const stores = useMemo(() => withNew(savedStores, newStores), [savedStores, newStores]);
  const departments = useMemo(() => withNew(savedDepartments, newDepartments), [savedDepartments, newDepartments]);

  const goTo = (next: Step) => {
    setAsked(null);
    setStep(next);
  };

  const readFile = (file: File) => {
    previewMut.mutate(file, {
      onSuccess: (data) => {
        const same = alreadyInApp(data.rows, people);
        const facts = {
          occupationOf: (person: AdminUser) => occupationNames.get(person.occupationId ?? '') ?? null,
          employeeIds: new Map(people.flatMap((p) => (p.employeeId ? [[p.employeeId.toUpperCase(), p] as const] : []))),
        };
        setStoreOfText(new Map());
        setDepartmentOf(new Map());
        setAccessOf(new Map());
        setAsked(null);
        setLoaded({
          ...data,
          same,
          fileName: file.name,
          store: guessStore(same.values()),
          rows: data.rows.map((row) => planRow(row, same.get(row.rowIndex), facts)),
        });
      },
    });
  };

  const rows = useMemo(() => loaded?.rows ?? [], [loaded]);
  const fileStore = loaded?.store ?? '';
  const adding = rows.filter((r) => r.action === 'add');
  const updating = rows.filter((r) => r.action === 'update');
  const chosen = [...adding, ...updating];

  /** By its name, else the store most of its people are in already. */
  const guessedStores = useMemo(() => {
    const guesses = new Map<string, string>();
    for (const { row: { storeText: text, storeId } } of rows) {
      if (!text || storeId || guesses.has(text)) continue;
      const there = rows.filter((r) => r.row.storeText === text).flatMap((r) => loaded?.same.get(r.row.rowIndex) ?? []);
      guesses.set(text, guessStoreNamed(text, stores) || guessStore(there));
    }
    return guesses;
  }, [rows, loaded, stores]);
  const storeChoice = (text: string) => storeOfText.get(text) ?? guessedStores.get(text) ?? '';
  const storeIdOf = (row: FileRow) => {
    if (row.storeId) return row.storeId;
    const store = row.storeText ? storeChoice(row.storeText) : fileStore;
    return store === NO_STORE ? '' : store;
  };
  const unknownStores = adding.flatMap(({ row }) => (row.storeText && !row.storeId ? [row.storeText] : []));
  const storeTexts = [...new Set(unknownStores)].map((text) => ({
    text,
    value: storeChoice(text),
    guessed: !storeOfText.has(text) && !!guessedStores.get(text),
    count: unknownStores.filter((t) => t === text).length,
  }));
  const withoutStore = adding.filter(({ row }) => !row.storeText);
  const storeRequired = withoutStore.length > 0 && rows.every(({ row }) => !row.storeText);

  const placeOf = ({ row, person, action }: Planned) => ({
    occupation: row.occupation ?? '',
    storeId: (action === 'update' && person?.storeId) || storeIdOf(row),
    departmentId: action === 'update' ? person?.departmentId ?? null : row.departmentId,
  });
  const toPlace = [...adding, ...updating.filter((r) => r.occupation)].map(placeOf);
  const matched = matchedGroups(toPlace);
  const groups: PlacedGroup[] = designationGroups(toPlace).map((group) => {
    const inStore = departments.filter((d) => !group.storeId || !d.storeId || d.storeId === group.storeId);
    const picked = departmentOf.get(group.key);
    const kept = picked !== undefined && (!picked || inStore.some((d) => d.id === picked));
    const department = kept ? picked : guessDepartment(group.occupation, group.storeId, departments, stores);
    return { ...group, departments: inStore, department, guessed: !!department && !kept };
  });
  const groupByKey = new Map(groups.map((g) => [g.key, g]));
  const departmentIdOf = (planned: Planned) => {
    const place = placeOf(planned);
    return place.departmentId ?? (groupByKey.get(groupKeyOf(place))?.department || null);
  };
  const roleOf = ({ row }: Planned) => accessOf.get(row.rowIndex) ?? row.role;
  const newPeople = adding.map((planned) => ({
    rowIndex: planned.row.rowIndex, name: fullName(planned.row), occupation: planned.row.occupation ?? '', storeId: storeIdOf(planned.row), role: roleOf(planned),
  }));
  const describe = (person: AdminUser) => [fullName(person), person.email, storeNameOf(stores, person.storeId)].filter(Boolean).join(' · ');

  const setAction = (rowIndex: number, action: RowAction) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => (r.row.rowIndex === rowIndex ? { ...r, action } : r)) });
  const setAll = (picked: boolean) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => ({ ...r, action: picked ? pickedByAll(r) : null })) });

  const applies: Record<Step, boolean> = {
    People: true,
    Stores: storeTexts.length > 0 || withoutStore.length > 0,
    Departments: groups.length > 0 || adding.length > 0,
    Access: adding.length > 0,
    Review: true,
  };
  const passwordError = signIn === 'password' ? (password ? passwordProblem(password) : 'Type the temporary password') : null;
  const pendingKeys = byStore(groups.filter((g) => placeStatus(g) === 'pending'), stores).flatMap((s) => s.groups.map((g) => g.key));
  const openStores = [...storeTexts.filter((t) => !t.value).map((t) => t.text), ...(storeRequired && !fileStore ? [''] : [])];
  const gaps: Partial<Record<Step, Gap | false>> = {
    People: chosen.length === 0 && { note: 'Nobody is picked', asks: [] },
    Stores: openStores.length > 0 && { note: `${openStores.length} left`, asks: openStores },
    Departments: pendingKeys.length > 0 && { note: `${pendingKeys.length} left`, asks: pendingKeys },
    Access: adding.length > 0 && !!passwordError && { note: passwordError, asks: ['password'] },
  };
  const gapAt = (at: Step) => (applies[at] && gaps[at]) || null;

  const at = STEPS.indexOf(step);
  const before = STEPS.slice(0, at).filter((s) => applies[s]).pop();
  const after = STEPS.slice(at + 1).find((s) => applies[s]);

  const showGap = ({ asks }: Gap) => {
    const ask = nextAfter(asks, asked) ?? '';
    setAsked(ask);
    showAsk(ask);
  };

  const submit = () => {
    const open = STEPS.find((s) => gapAt(s));
    if (open) return goTo(open);
    importMut.mutate(
      {
        users: adding.map((planned) => {
          const { rowIndex, email, firstName, lastName, phone, gender, occupation, employeeId } = planned.row;
          return { rowIndex, email, firstName, lastName, phone, gender, occupation, employeeId: planned.idProblem ? null : employeeId, role: roleOf(planned), departmentId: departmentIdOf(planned), storeId: storeIdOf(planned.row) || null };
        }),
        // A person the file lists twice is saved once.
        updates: [...new Map(updating.map((planned) => {
          const { row, person, occupation, employeeId } = planned;
          return [person!.id, { rowIndex: row.rowIndex, id: person!.id, occupation, employeeId, departmentId: departmentIdOf(planned) }];
        })).values()],
        signIn: !adding.length ? undefined : signIn === 'password' ? { password } : { sendSetupCode: true },
      },
      { onSuccess: setResult },
    );
  };

  /** The new people as a sheet that can be uploaded here as it is. A department that is only our guess is left empty. */
  const downloadNew = () =>
    downloadPeopleSheet(
      rows.filter((r) => r.kind === 'add').map((planned) => {
        const { row } = planned;
        const departmentId = row.departmentId ?? departmentOf.get(groupKeyOf(placeOf(planned)));
        return [
          planned.idProblem ? '' : row.employeeId, fullName(row), row.email, row.occupation, ROLE_LABEL[roleOf(planned)], departments.find((d) => d.id === departmentId)?.name ?? '',
          storeNameOf(stores, storeIdOf(row)) ?? row.storeText, row.phone, row.gender && GENDER_WORD[row.gender],
        ];
      }),
      'new-people.csv',
    );

  const footer = (() => {
    if (result) return <Button onClick={onClose} className="max-sm:h-11 max-sm:w-full">Done</Button>;
    if (!loaded) return undefined;
    const changeFile = () => setLoaded(null);
    if (step === 'Review') {
      const label = adding.length && updating.length ? `Add ${adding.length} and update ${updating.length}` : `${adding.length ? 'Add' : 'Update'} ${peopleCount(chosen.length)}`;
      return <StepFooter back={{ label: 'Back', onClick: () => goTo(before!), disabled: importMut.isPending }} next={{ label, onClick: submit, isLoading: importMut.isPending }} />;
    }
    const gap = gapAt(step);
    const nobodyFits = step === 'People' && rows.every((r) => !r.action && !pickedByAll(r) && r.kind !== 'check');
    return (
      <StepFooter
        back={step === 'People' ? (nobodyFits ? undefined : { label: 'Change file', onClick: changeFile }) : { label: 'Back', onClick: () => goTo(before!) }}
        next={nobodyFits ? { label: 'Choose another file', onClick: changeFile } : { label: 'Next', onClick: () => (gap ? showGap(gap) : goTo(after!)) }}
        note={gap && (gap.asks.length ? { tone: 'check', text: gap.note, go: { label: 'Show the next one', onClick: () => showGap(gap) } } : { tone: 'check', text: gap.note })}
      />
    );
  })();

  const resultTitle = result && [
    (result.created > 0 || !result.updated) && `${peopleCount(result.created)} added`,
    result.updated > 0 && `${result.created ? result.updated : peopleCount(result.updated)} updated`,
  ].filter(Boolean).join(', ');
  const resultDetail = result && [
    result.created > 0 && (signIn === 'password' ? 'New people sign in with this password the first time, then must choose their own.' : `${result.setupCodesSent} got a code by email to set their password.`),
    result.withoutOccupation > 0 && `The designations of ${peopleCount(result.withoutOccupation)} were not saved. Use Set occupations on the People page.`,
  ].filter(Boolean).join(' ');

  const notes = loaded ? [
    loaded.truncated && 'Only the first 300 rows are shown. Split the file to add the rest.',
    loaded.skippedEmpty > 0 && `${loaded.skippedEmpty} empty ${loaded.skippedEmpty === 1 ? 'row was' : 'rows were'} skipped.`,
    loaded.unknownColumns.length > 0 && `Not used: ${loaded.unknownColumns.join(', ')}.`,
  ].filter((note) => note !== false) : [];

  const reviewLines = (): ReviewLine[] => {
    const change = (to: Step) => (applies[to] ? () => goTo(to) : undefined);
    const guessedCount = groups.filter((g) => g.guessed).length;
    const unplaced = chosen.filter((r) => (r.action === 'add' || r.occupation) && !departmentIdOf(r)).length;
    const leftOut = rows.filter((r) => !r.action && r.kind !== 'done').length;
    return [
      ...(adding.length ? [{
        label: 'Stores',
        value: byStore(newPeople, stores).map((s) => `${s.name} ${s.groups.length}`).join(', '),
        detail: newStores.length > 0 && `${newStores.map((s) => s.name).join(', ')} ${newStores.length === 1 ? 'is' : 'are'} new and already created.`,
        onChange: change('Stores'),
      }] : []),
      ...(applies.Departments ? [{
        label: 'Departments',
        value: unplaced ? `${peopleCount(unplaced)} without a department` : 'Everyone has one',
        warning: guessedCount > 0 && `${guessedCount} ${guessedCount === 1 ? 'was' : 'were'} guessed by us.`,
        onChange: change('Departments'),
      }] : []),
      ...(adding.length ? [
        {
          label: 'Access',
          value: [...new Set(newPeople.map((p) => p.role))].map((role) => `${ROLE_LABEL[role]} ${newPeople.filter((p) => p.role === role).length}`).join(', '),
          onChange: change('Access'),
        },
        { label: 'First sign-in', value: signIn === 'password' ? `One password for all: ${password}` : 'Each gets a code by email', onChange: change('Access') },
      ] : []),
      ...(leftOut ? [{ label: 'Left out', value: peopleCount(leftOut), onChange: change('People') }] : []),
    ];
  };

  return (
    <ImportModal
      onClose={onClose}
      title="Add people from a file"
      description={result ? 'Import finished' : loaded ? loaded.fileName : 'New people are added. People already here are updated.'}
      steps={STEPS}
      step={result ? STEPS.length : at}
      size="xl"
      dirty={!!loaded && !result}
      footer={footer}
    >
      {!loaded && (
        <ImportUpload
          onFile={readFile}
          reading={previewMut.isPending}
          limit="up to 300 people"
          columns={IMPORT_COLUMNS}
          note="You check everyone before saving. Admin, Owner and PC accounts are not added here."
          actions={(
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download size={16} aria-hidden="true" />
              Download template
            </Button>
          )}
        />
      )}

      {result && (
        <div className="flex flex-col gap-4">
          <ImportResult
            created={result.created + result.updated}
            failedText="could not be saved"
            title={resultTitle ?? ''}
            detail={resultDetail || undefined}
            failed={result.failed.map((f) => ({ key: f.rowIndex, label: `Row ${f.rowIndex}, ${f.email}`, message: f.reason }))}
          />
          {signIn === 'password' && result.created > 0 && <PasswordToCopy password={password} />}
        </div>
      )}

      {loaded && !result && step === 'People' && (
        <UserImportPeople
          rows={rows}
          notes={notes}
          storeOf={({ row }) => storeNameOf(stores, storeIdOf(row)) ?? row.storeText}
          describe={describe}
          onAction={setAction}
          onPickAll={setAll}
          onDownloadNew={downloadNew}
          showAll={asked !== null}
        />
      )}

      {loaded && !result && step === 'Stores' && (
        <UserImportStores
          stores={stores}
          texts={storeTexts}
          onText={(text, id) => setStoreOfText((prev) => withEntries(prev, [[text, id]]))}
          onCreate={(text, name) => setCreatingStore({ text, name })}
          blank={withoutStore.length ? { value: fileStore, required: storeRequired, count: withoutStore.length, onChange: (store) => setLoaded((prev) => prev && { ...prev, store }) } : null}
          asked={asked}
        />
      )}

      {loaded && !result && step === 'Departments' && (
        <UserImportDepartments
          groups={groups}
          matched={matched}
          departments={departments}
          stores={stores}
          onDepartment={(choices) => setDepartmentOf((prev) => withEntries(prev, choices.map(({ key, departmentId }) => [key, departmentId])))}
          onCreate={(forGroups, name, onCreated) => setCreatingDepartment({ groups: forGroups, name, onCreated })}
          asked={asked}
        />
      )}

      {loaded && !result && step === 'Access' && (
        <UserImportAccess
          people={newPeople}
          stores={stores}
          onAccess={(rowIndexes, role) => setAccessOf((prev) => withEntries(prev, rowIndexes.map((i) => [i, role])))}
          signIn={signIn}
          onSignIn={setSignIn}
          password={password}
          onPassword={setPassword}
          passwordWrong={asked === 'password' && !!passwordError}
        />
      )}

      {loaded && !result && step === 'Review' && (
        <UserImportReview
          summary={importSummary({ added: adding.length, updated: updating.length, stores: newStores.length, departments: newDepartments.length })}
          lines={reviewLines()}
        />
      )}

      {creatingStore && (
        <StoreForm
          nested
          prefillName={creatingStore.name}
          onClose={() => setCreatingStore(null)}
          onCreated={(store) => {
            setNewStores((prev) => [...prev, store]);
            setStoreOfText((prev) => withEntries(prev, [[creatingStore.text, store.id]]));
          }}
        />
      )}

      {creatingDepartment && (
        <DepartmentForm
          nested
          prefillName={creatingDepartment.name}
          prefillStoreId={new Set(creatingDepartment.groups.map((g) => g.storeId)).size === 1 ? creatingDepartment.groups[0]!.storeId : undefined}
          onClose={() => setCreatingDepartment(null)}
          onCreated={(department) => {
            // Made for another store than the one they work in, it can not be theirs.
            const fits = creatingDepartment.groups.filter((g) => !department.storeId || !g.storeId || g.storeId === department.storeId);
            setNewDepartments((prev) => [...prev, department]);
            setDepartmentOf((prev) => withEntries(prev, fits.map((g) => [g.key, department.id])));
            creatingDepartment.onCreated();
          }}
        />
      )}
    </ImportModal>
  );
};
