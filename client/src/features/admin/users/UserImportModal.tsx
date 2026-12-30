import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../../../components';
import {
  ImportModal, ImportNote, ImportPickBar, ImportResult, ImportUpload, StepFooter, type SheetColumn,
} from '../../../components/importDialog';
import { csvBlob, downloadBlob, type TableRows } from '../../../lib/exportTable';
import type { AdminUser, ImportRole, UserImportPreview, UserImportResult, UserImportRow as FileRow } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import { useOccupationNames } from '../department/useOccupationNames';
import { useImportUsersMutation, useUserImportPreviewMutation } from '../hook';
import { PasswordToCopy } from './PasswordPanels';
import { passwordProblem } from './passwordTools';
import { ImportSignInCard, ImportStoreCard, ImportWorkCard, NO_STORE, type SignIn } from './UserImportCards';
import { UserImportList } from './UserImportRows';
import { fullName, peopleCount } from './userDisplay';
import { ROLE_LABEL } from './userImportDisplay';
import {
  alreadyInApp, designationGroups, groupKeyOf, guessDepartment, guessStore, guessStoreNamed, pickedByAll, planRow, storeNameOf,
  type LikelySame, type PlannedRow, type RowAction, type RowKind,
} from './userImportPlan';

interface UserImportModalProps {
  /** Everyone in the app, to tell who in the file is new. */
  people: readonly AdminUser[];
  departments: readonly Department[];
  stores: readonly { id: string; name: string }[];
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

const STEPS = ['Add file', 'People', 'Set up', 'Done'] as const;

const SECTIONS: { kind: RowKind; title: string }[] = [
  { kind: 'check', title: 'May already be in the app' },
  { kind: 'add', title: 'New people' },
  { kind: 'update', title: 'Already in the app' },
  { kind: 'left', title: 'Left, by your file' },
  { kind: 'blocked', title: 'Can not be added' },
];

const COLUMNS: readonly SheetColumn[] = [
  { name: 'Name', required: true, help: 'Or use First name and Last name' },
  { name: 'Email', required: true, help: 'Their login' },
  { name: 'Designation', required: false, help: 'What they do, such as Cashier. It never changes their access' },
  { name: 'Employee ID', required: false, help: 'Such as VJS0142. Empty = the next one is given automatically' },
  { name: 'Status', required: false, help: 'Anyone marked Inactive or Left is not picked' },
  { name: 'Access', required: false, help: 'What they can see: User, Agent, Manager, Senior or Approval manager. Empty = User' },
  { name: 'Department', required: false, help: 'Must match an existing department. Or choose it in the next step' },
  { name: 'Store', required: false, help: 'You match it to your stores in the next step' },
  { name: 'Phone', required: false, help: '10 to 15 digits' },
  { name: 'Gender', required: false, help: 'Female or Male' },
];

const SHEET_HEAD = ['Employee ID', 'Name', 'Email', 'Designation', 'Access', 'Department', 'Store', 'Phone', 'Gender'];
const downloadSheet = (rows: TableRows, fileName: string) => downloadBlob(csvBlob([SHEET_HEAD, ...rows]), fileName);

const downloadTemplate = () =>
  downloadSheet([
    ['VJS0101', 'Asha Verma', 'asha@example.com', 'Sales Assistant', 'User', 'Sales', 'Solan', '9876543210', 'Female'],
    ['', 'Ravi Kumar', 'ravi@example.com', 'Accountant', 'Manager', 'Accounts', 'Rohru', '', 'Male'],
  ], 'people-import-template.csv');

const GENDER_WORD = { FEMALE: 'Female', MALE: 'Male' } as const;
const withEntry = <V,>(map: ReadonlyMap<string, V>, key: string, value: V): ReadonlyMap<string, V> => new Map(map).set(key, value);

export const UserImportModal = ({ people, departments, stores, onClose }: UserImportModalProps) => {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [settingUp, setSettingUp] = useState(false);
  const [result, setResult] = useState<UserImportResult | null>(null);
  const [storeOfText, setStoreOfText] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [departmentOf, setDepartmentOf] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [accessOf, setAccessOf] = useState<ReadonlyMap<string, ImportRole>>(() => new Map());
  const [signIn, setSignIn] = useState<SignIn>('password');
  const [password, setPassword] = useState('');
  const occupationNames = useOccupationNames();
  const previewMut = useUserImportPreviewMutation();
  const importMut = useImportUsersMutation();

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
  const done = rows.filter((r) => r.kind === 'done');
  const choosable = rows.filter((r) => r.kind !== 'done');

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
  const storeTexts = [...new Set(adding.flatMap(({ row }) => (row.storeText && !row.storeId ? [row.storeText] : [])))]
    .map((text) => ({ text, value: storeChoice(text), guessed: !storeOfText.has(text) && !!guessedStores.get(text) }));
  const withoutStore = adding.filter(({ row }) => !row.storeText);
  const storeRequired = withoutStore.length > 0 && rows.every(({ row }) => !row.storeText);

  const settingDesignation = updating.filter((r) => r.occupation);

  const placeOf = ({ row, person, action }: Planned) => ({
    occupation: row.occupation ?? '',
    storeId: (action === 'update' && person?.storeId) || storeIdOf(row),
    departmentId: action === 'update' ? person?.departmentId ?? null : row.departmentId,
    role: action === 'update' ? null : row.role,
  });
  const groups = designationGroups([...adding, ...settingDesignation].map(placeOf)).map((group) => {
    const inStore = departments.filter((d) => !group.storeId || !d.storeId || d.storeId === group.storeId);
    const picked = departmentOf.get(group.key);
    const guess = group.needsDepartment ? guessDepartment(group.occupation, group.storeId, departments, stores) : '';
    const department = picked !== undefined && (!picked || inStore.some((d) => d.id === picked)) ? picked : guess;
    return { ...group, role: group.role === null ? null : accessOf.get(group.key) ?? group.role, departments: inStore, department, guessed: !!department && picked !== department };
  });
  const groupByKey = new Map(groups.map((g) => [g.key, g]));
  const departmentIdOf = (planned: Planned) => {
    const place = placeOf(planned);
    return place.departmentId ?? (groupByKey.get(groupKeyOf(place))?.department || null);
  };
  const roleOf = (planned: Planned) => accessOf.get(groupKeyOf(placeOf(planned))) ?? planned.row.role;
  const departmentName = (id: string | null) => departments.find((d) => d.id === id)?.name ?? '';
  const describe = (person: AdminUser) => [fullName(person), person.email, storeNameOf(stores, person.storeId)].filter(Boolean).join(' · ');

  const setAction = (rowIndex: number, action: RowAction) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => (r.row.rowIndex === rowIndex ? { ...r, action } : r)) });
  const setAll = (picked: boolean) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => ({ ...r, action: picked ? pickedByAll(r) : null })) });

  const nothingChosen = !adding.length && !updating.length;
  const blocker = (() => {
    if (nothingChosen) return null;
    const storeless = storeTexts.find((t) => !t.value);
    if (storeless) return `Choose the store for ${storeless.text}`;
    if (storeRequired && !fileStore) return 'Choose their store';
    const unplaced = groups.filter((g) => g.needsDepartment && g.occupation && !g.department);
    if (unplaced.length) return `Choose a department for ${unplaced[0]!.occupation}${unplaced.length > 1 ? ` and ${unplaced.length - 1} more` : ''}`;
    if (adding.length && signIn === 'password' && passwordProblem(password)) return password ? passwordProblem(password) : 'Type the temporary password';
    return null;
  })();

  const submit = () => {
    if (nothingChosen || blocker) return;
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
    downloadSheet(
      rows.filter((r) => r.kind === 'add').map((planned) => {
        const { row } = planned;
        const chosen = row.departmentId ?? departmentOf.get(groupKeyOf(placeOf(planned))) ?? null;
        return [
          planned.idProblem ? '' : row.employeeId, fullName(row), row.email, row.occupation, ROLE_LABEL[roleOf(planned)], departmentName(chosen),
          storeNameOf(stores, storeIdOf(row)) ?? row.storeText, row.phone, row.gender && GENDER_WORD[row.gender],
        ];
      }),
      'new-people.csv',
    );

  const setupNeeded = adding.length > 0 || groups.length > 0;
  const submitLabel = [adding.length > 0 && `Add ${adding.length}`, updating.length > 0 && `${adding.length ? 'update' : 'Update'} ${updating.length}`].filter(Boolean).join(' and ');
  const save = { label: submitLabel || 'Nobody picked', onClick: submit, disabled: nothingChosen || !!blocker, isLoading: importMut.isPending };
  const toCheck = rows.filter((r) => r.action === null && (r.kind === 'check' || r.otherName)).length;

  const footer = (() => {
    if (result) return <Button onClick={onClose} className="max-sm:h-11 max-sm:w-full">Done</Button>;
    if (!loaded) return undefined;
    if (settingUp) return <StepFooter back={{ label: 'Back', onClick: () => setSettingUp(false), disabled: importMut.isPending }} next={save} note={blocker ? { tone: 'fix', text: blocker } : null} />;
    return (
      <StepFooter
        back={{ label: 'Change file', onClick: () => setLoaded(null), disabled: importMut.isPending }}
        next={setupNeeded ? { label: `Next, ${peopleCount(adding.length + updating.length)}`, onClick: () => setSettingUp(true) } : save}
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

  return (
    <ImportModal
      onClose={onClose}
      title="Add or update people from a file"
      description={result ? 'Import finished' : loaded ? loaded.fileName : 'Upload a staff list. New people are added, and people already here get their designation and ID.'}
      steps={STEPS}
      step={result ? 3 : settingUp ? 2 : loaded ? 1 : 0}
      size="xl"
      dirty={!!loaded && !result}
      footer={footer}
    >
      {!loaded && (
        <ImportUpload
          onFile={readFile}
          reading={previewMut.isPending}
          limit="up to 300 people"
          columns={COLUMNS}
          note="Upload your whole staff list. We find who is already here, and you check everything before it is saved. Admin, Owner and PC accounts can not be added here."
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

      {loaded && !result && !settingUp && (
        <div className="flex flex-col gap-4">
          {(loaded.truncated || loaded.skippedEmpty > 0 || loaded.unknownColumns.length > 0) && (
            <ImportNote>
              {loaded.truncated && 'Only the first 300 rows are shown. Split the file to add the rest. '}
              {loaded.skippedEmpty > 0 && `${loaded.skippedEmpty} empty ${loaded.skippedEmpty === 1 ? 'row was' : 'rows were'} skipped. `}
              {loaded.unknownColumns.length > 0 && `Not used: ${loaded.unknownColumns.join(', ')}.`}
            </ImportNote>
          )}

          {done.length > 0 && (
            <ImportNote><span className="font-semibold text-text">{peopleCount(done.length)} with nothing to change:</span> {done.map(({ row }) => fullName(row) || row.email).join(', ')}</ImportNote>
          )}

          {choosable.length > 0 && (
            <div className="sticky top-0 z-10 -my-2 bg-surface py-1">
              <ImportPickBar
                picked={adding.length + updating.length}
                total={choosable.length}
                pickable={choosable.filter((r) => r.action || pickedByAll(r)).length}
                issue={toCheck > 0 ? { tone: 'check', text: `${toCheck} to check` } : null}
                onPickAll={setAll}
              />
            </div>
          )}

          {SECTIONS.map(({ kind, title }) => {
            const inKind = rows.filter((r) => r.kind === kind);
            if (!inKind.length) return null;
            return (
              <section key={kind} className="flex flex-col gap-2" aria-label={title}>
                <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-baseline gap-1.5 t-card font-display font-bold text-text">
                    {title}
                    <span className="t-meta font-medium tabular-nums text-text-muted">{inKind.length}</span>
                  </h3>
                  {kind === 'add' && (
                    <Button variant="outline" size="sm" onClick={downloadNew} className="pointer-coarse:h-11">
                      <Download size={16} aria-hidden="true" />
                      Download as CSV
                    </Button>
                  )}
                </div>
                <UserImportList label={title} rows={inKind} storeOf={({ row }) => storeNameOf(stores, storeIdOf(row)) ?? row.storeText} describe={describe} onAction={setAction} />
              </section>
            );
          })}
        </div>
      )}

      {loaded && !result && settingUp && (
        <div className="flex flex-col gap-3">
          {(storeTexts.length > 0 || withoutStore.length > 0) && (
            <ImportStoreCard
              stores={stores}
              texts={storeTexts}
              onText={(text, id) => setStoreOfText((prev) => withEntry(prev, text, id))}
              blank={withoutStore.length ? { value: fileStore, required: storeRequired, onChange: (store) => setLoaded((prev) => prev && { ...prev, store }) } : null}
            />
          )}

          {groups.length > 0 && (
            <ImportWorkCard
              groups={groups}
              stores={stores}
              onDepartment={(key, id) => setDepartmentOf((prev) => withEntry(prev, key, id))}
              onAccess={(key, role) => setAccessOf((prev) => withEntry(prev, key, role))}
            />
          )}

          {adding.length > 0 && <ImportSignInCard signIn={signIn} onSignIn={setSignIn} password={password} onPassword={setPassword} />}
        </div>
      )}
    </ImportModal>
  );
};
