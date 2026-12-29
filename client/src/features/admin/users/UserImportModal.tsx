import { useMemo, useState } from 'react';
import { BriefcaseBusiness, Building2, Download, KeyRound, Mail, Store, UserRound, Wand2 } from 'lucide-react';
import { Button, Combobox, IconChip, Input, SlidingTabs, type SlidingTabOption } from '../../../components';
import {
  FIELD_RING, ImportCard, ImportFooter, ImportIssue, ImportModal, ImportNote, ImportPickBar, ImportPickRow, ImportResult, ImportUpload, SHEET_SUBHEAD_CLASS, type SheetColumn,
} from '../../../components/importDialog';
import { csvBlob, downloadBlob } from '../../../lib/exportTable';
import type { AdminUser, UserImportPreview, UserImportResult, UserImportRow } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import { departmentOptions } from '../../departments/departmentOptions';
import { useImportUsersMutation, useUserImportPreviewMutation } from '../hook';
import { FormField } from './FormField';
import { PasswordToCopy } from './PasswordPanels';
import { generatePassword, passwordProblem } from './passwordTools';
import { fullName, peopleCount } from './userDisplay';
import { ROLE_LABEL } from './userImportDisplay';
import { alreadyInApp, designationGroups, groupKeyOf, guessDepartment, guessStore, storeNameOf, storeOf, type LikelySame } from './userImportPlan';

interface UserImportModalProps {
  /** Everyone in the app, to spot people the file lists under another email. */
  people: readonly AdminUser[];
  departments: readonly Department[];
  stores: readonly { id: string; name: string }[];
  onClose: () => void;
}

/** `check`: may be in the app already. `left`: the file says they have left. */
type Kind = 'new' | 'check' | 'left' | 'blocked';
type Draft = UserImportRow & { include: boolean; problem: string | null; same: LikelySame<AdminUser> | null; kind: Kind };
type Loaded = Omit<UserImportPreview, 'rows'> & {
  rows: Draft[];
  fileName: string;
  store: string;
  /** Names from the file whose email already has an account; there is nothing to do for them. */
  here: string[];
};
type SignIn = 'password' | 'code';

const KINDS: { kind: Kind; title: string }[] = [
  { kind: 'new', title: 'New people' },
  { kind: 'check', title: 'May already be in the app' },
  { kind: 'left', title: 'Left, by your file' },
  { kind: 'blocked', title: 'Can not be added' },
];

const SIGN_IN_TABS: SlidingTabOption<SignIn>[] = [
  { value: 'password', label: 'One password for all', shortLabel: 'One password', icon: KeyRound },
  { value: 'code', label: 'Email each a code', shortLabel: 'Email a code', icon: Mail },
];

const COLUMNS: readonly SheetColumn[] = [
  { name: 'Name', required: true, help: 'Or use First name and Last name' },
  { name: 'Email', required: true, help: 'Their login. Must be new' },
  { name: 'Designation', required: false, help: 'What they do, such as Cashier' },
  { name: 'Status', required: false, help: 'Anyone marked Inactive or Left is not picked' },
  { name: 'Role', required: false, help: 'User, Agent, Manager, Senior or Approval manager. Empty = User' },
  { name: 'Department', required: false, help: 'Must match an existing department. Or choose it in the next step' },
  { name: 'Store', required: false, help: 'Must match an existing store. Or choose it in the next step' },
  { name: 'Phone', required: false, help: '10 to 15 digits' },
  { name: 'Gender', required: false, help: 'Female or Male' },
];

const downloadTemplate = () =>
  downloadBlob(
    csvBlob([
      ['Name', 'Email', 'Designation', 'Role', 'Department', 'Store', 'Phone', 'Gender'],
      ['Asha Verma', 'asha@example.com', 'Sales Assistant', 'User', 'Sales', 'Solan', '9876543210', 'Female'],
      ['Ravi Kumar', 'ravi@example.com', 'Accountant', 'Manager', 'Accounts', 'Rohru', '', 'Male'],
    ]),
    'people-import-template.csv',
  );

const problemOf = (row: UserImportRow): string | null => {
  if (!row.firstName) return 'Name is missing';
  if (!row.email) return 'Email is missing';
  if (row.emailInvalid) return 'Email is not valid';
  if (row.duplicateInFile) return 'Email appears twice in the file';
  if (row.phoneInvalid) return `Phone "${row.phoneText}" is not valid`;
  if (row.departmentShared) return `Several stores have "${row.departmentText}". Fill in the Store column`;
  if (row.departmentText && !row.departmentId) return `No department called "${row.departmentText}"`;
  if (row.storeText && !row.storeId) return `No store called "${row.storeText}"`;
  if (!row.roleMatched) return `Role "${row.roleText}" is not recognised`;
  return null;
};

const kindOf = (row: UserImportRow, problem: string | null, same: Draft['same']): Kind =>
  problem ? 'blocked' : row.left ? 'left' : same ? 'check' : 'new';

export const UserImportModal = ({ people, departments, stores, onClose }: UserImportModalProps) => {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [result, setResult] = useState<UserImportResult | null>(null);
  const [departmentOf, setDepartmentOf] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [signIn, setSignIn] = useState<SignIn>('password');
  const [password, setPassword] = useState('');
  const previewMut = useUserImportPreviewMutation();
  const importMut = useImportUsersMutation();

  const readFile = (file: File) => {
    previewMut.mutate(file, {
      onSuccess: (data) => {
        const same = alreadyInApp(data.rows, people);
        setDepartmentOf(new Map());
        setLoaded({
          ...data,
          fileName: file.name,
          store: guessStore(same.values()),
          here: data.rows.filter((r) => r.alreadyExists).map((r) => fullName(r) || r.email),
          rows: data.rows.filter((r) => !r.alreadyExists).map((r) => {
            const problem = problemOf(r);
            const match = same.get(r.email) ?? null;
            const kind = kindOf(r, problem, match);
            return { ...r, problem, same: match, kind, include: kind === 'new' };
          }),
        });
      },
    });
  };

  const rows = useMemo(() => loaded?.rows ?? [], [loaded]);
  const fileStore = loaded?.store ?? '';
  const chosen = useMemo(() => rows.filter((r) => r.include), [rows]);
  const blocked = rows.filter((r) => r.problem).length;
  const askStore = rows.some((r) => !r.storeText);
  const noStoreInFile = askStore && rows.every((r) => !r.storeText);

  const groups = useMemo(() => designationGroups(chosen, fileStore).map((group) => {
    const inStore = departments.filter((d) => !group.storeId || !d.storeId || d.storeId === group.storeId);
    const options = departmentOptions(inStore, stores);
    const picked = departmentOf.get(group.key);
    const guess = guessDepartment(group.occupation, group.storeId, departments);
    const department = picked !== undefined && (!picked || options.some((o) => o.value === picked)) ? picked : guess;
    return { ...group, options, department, guessed: !!department && picked !== department };
  }), [chosen, fileStore, departments, stores, departmentOf]);
  const groupByKey = useMemo(() => new Map(groups.map((g) => [g.key, g])), [groups]);
  const severalStores = new Set(groups.map((g) => g.storeId)).size > 1;
  const departmentIdOf = (row: UserImportRow) => row.departmentId ?? (groupByKey.get(groupKeyOf(row, fileStore))?.department || null);
  const departmentName = (id: string | null) => departments.find((d) => d.id === id)?.name ?? '';

  const toggle = (rowIndex: number) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => (r.rowIndex === rowIndex && !r.problem ? { ...r, include: !r.include } : r)) });
  /** Pick all means everyone new; the doubtful ones are picked one by one. */
  const setAll = (include: boolean) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => ({ ...r, include: include && (r.kind === 'new' || r.include) })) });
  const setStore = (store: string) => setLoaded((prev) => prev && { ...prev, store });

  const unplaced = groups.filter((g) => g.occupation && !g.department);
  const blocker = (() => {
    if (!chosen.length) return null;
    if (noStoreInFile && !fileStore) return 'Choose their store';
    if (unplaced.length) return `Choose a department for ${unplaced[0]!.occupation}${unplaced.length > 1 ? ` and ${unplaced.length - 1} more` : ''}`;
    if (signIn === 'password' && passwordProblem(password)) return password ? passwordProblem(password) : 'Type the temporary password';
    return null;
  })();

  const submit = () => {
    if (!chosen.length || blocker) return;
    importMut.mutate(
      {
        users: chosen.map((r) => ({
          rowIndex: r.rowIndex, email: r.email, firstName: r.firstName, lastName: r.lastName, role: r.role, phone: r.phone, gender: r.gender, occupation: r.occupation,
          departmentId: departmentIdOf(r), storeId: storeOf(r, fileStore) || null,
        })),
        signIn: signIn === 'password' ? { password } : { sendSetupCode: true },
      },
      { onSuccess: setResult },
    );
  };

  const description = loaded ? loaded.fileName : 'Upload a CSV or Excel (.xlsx) file. You check every row before anyone is added.';
  const reviewFooter = loaded ? (
    <ImportFooter
      onBack={() => setLoaded(null)}
      label={chosen.length ? `Add ${peopleCount(chosen.length)}` : 'Nobody to add'}
      onSubmit={submit}
      disabled={!chosen.length || !!blocker}
      isPending={importMut.isPending}
      blocker={blocker}
    />
  ) : undefined;
  const resultDetail = [
    signIn === 'password' ? 'Everyone signs in with this password the first time, then must choose their own.' : `${result?.setupCodesSent ?? 0} got a code by email to set their password.`,
    result && result.withoutOccupation > 0 && `The designations of ${peopleCount(result.withoutOccupation)} were not saved. Use Set occupations on the People page.`,
  ].filter(Boolean).join(' ');

  return (
    <ImportModal
      onClose={onClose}
      title="Add people from a file"
      description={result ? 'Import finished' : description}
      step={result ? 2 : loaded ? 1 : 0}
      size="xl"
      dirty={!!loaded && !result}
      footer={result ? <Button onClick={onClose} className="max-sm:h-11 max-sm:w-full">Done</Button> : reviewFooter}
    >
      {!loaded && (
        <ImportUpload
          onFile={readFile}
          reading={previewMut.isPending}
          limit="up to 300 people"
          columns={COLUMNS}
          note="Admin, Owner and PC accounts can not be added here. Everyone chooses their own password the first time they sign in."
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
            created={result.created}
            title={`${peopleCount(result.created)} added`}
            detail={result.created > 0 ? resultDetail : undefined}
            failed={result.failed.map((f) => ({ key: f.rowIndex, label: `Row ${f.rowIndex}, ${f.email}`, message: f.reason }))}
          />
          {signIn === 'password' && result.created > 0 && <PasswordToCopy password={password} />}
        </div>
      )}

      {loaded && !result && (
        <div className="flex flex-col gap-3">
          {(loaded.truncated || loaded.skippedEmpty > 0 || loaded.unknownColumns.length > 0) && (
            <ImportNote>
              {loaded.truncated && 'Only the first 300 rows are shown. Split the file to add the rest. '}
              {loaded.skippedEmpty > 0 && `${loaded.skippedEmpty} empty ${loaded.skippedEmpty === 1 ? 'row was' : 'rows were'} skipped. `}
              {loaded.unknownColumns.length > 0 && `Ignored columns: ${loaded.unknownColumns.join(', ')}.`}
            </ImportNote>
          )}

          {loaded.here.length > 0 && (
            <ImportNote><span className="font-semibold text-text">{peopleCount(loaded.here.length)} already in the app:</span> {loaded.here.join(', ')}</ImportNote>
          )}

          {(askStore || groups.length > 0) && (
            <ImportCard id="import-place" title="Where they work">
              {askStore && (
                <FormField label={noStoreInFile ? 'Store' : 'Store, when the file gives none'}>
                  <Combobox
                    label="Store"
                    icon={Store}
                    value={fileStore}
                    onChange={setStore}
                    placeholder="Choose a store"
                    options={stores.map((s) => ({ value: s.id, label: s.name }))}
                    emptyOptionLabel={noStoreInFile ? undefined : 'No store'}
                    className={noStoreInFile && !fileStore ? FIELD_RING.fix : undefined}
                  />
                </FormField>
              )}
              {groups.length > 0 && (
                <ul className="flex flex-col gap-3" aria-label="Department for each designation">
                  {groups.map((g) => (
                    <li key={g.key} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5 t-card font-display font-semibold text-text">
                        <span className="break-words">{g.occupation || 'No designation'}</span>
                        <span className="t-meta font-normal tabular-nums text-text-muted">
                          {peopleCount(g.count)}{severalStores && g.storeId ? ` · ${storeNameOf(stores, g.storeId)}` : ''}
                        </span>
                      </span>
                      <div className="w-full shrink-0 sm:w-64">
                        <Combobox
                          label={`Department for ${g.occupation || 'people without a designation'}`}
                          icon={Building2}
                          value={g.department}
                          onChange={(id) => setDepartmentOf((prev) => new Map(prev).set(g.key, id))}
                          placeholder="Choose a department"
                          options={g.options}
                          emptyOptionLabel={g.occupation ? undefined : 'No department'}
                          className={g.occupation && !g.department ? FIELD_RING.fix : g.guessed ? FIELD_RING.check : undefined}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {groups.some((g) => g.guessed) && <ImportIssue tone="check">Departments with an amber outline are our guess. Please check them.</ImportIssue>}
            </ImportCard>
          )}

          {rows.length > 0 && (
            <>
              <ImportCard id="import-sign-in" title="How they sign in the first time">
                <SlidingTabs label="How they sign in the first time" fill pressed options={SIGN_IN_TABS} value={signIn} onChange={setSignIn} />
                {signIn === 'password' ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-end gap-2">
                      <Input
                        id="import-password"
                        label="Temporary password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="8 letters or more"
                        containerClassName="min-w-0 flex-1"
                      />
                      <Button type="button" variant="outline" onClick={() => setPassword(generatePassword())} className="h-11 shrink-0">
                        <Wand2 aria-hidden />
                        Make one
                      </Button>
                    </div>
                    <p className="t-meta text-text-muted">Use a capital letter and a number. Everyone must choose their own password the first time they sign in.</p>
                  </div>
                ) : (
                  <p className="t-meta text-text-muted">Each person gets a code by email and sets their own password with it.</p>
                )}
              </ImportCard>

              <ImportPickBar
                picked={chosen.length}
                total={rows.length}
                pickable={rows.filter((r) => r.kind === 'new' || (r.include && !r.problem)).length}
                issue={blocked > 0 ? { tone: 'fix', text: `${blocked} can not be added` } : null}
                onPickAll={setAll}
              />
            </>
          )}

          {KINDS.map(({ kind, title }) => {
            const inKind = rows.filter((r) => r.kind === kind);
            if (!inKind.length) return null;
            return (
              <section key={kind} className="flex flex-col gap-2" aria-label={title}>
                <h3 className={SHEET_SUBHEAD_CLASS}>{title} <span className="font-normal tabular-nums text-text-muted">{inKind.length}</span></h3>
                <ul className="flex flex-col gap-2">
                  {inKind.map((row) => {
                    const department = departmentName(departmentIdOf(row));
                    const store = storeNameOf(stores, storeOf(row, fileStore));
                    return (
                      <ImportPickRow key={row.rowIndex} picked={row.include} blocked={!!row.problem} onPick={() => toggle(row.rowIndex)}>
                        <span className="flex min-w-0 flex-col">
                          <span className="line-clamp-1 t-card font-display font-semibold text-text">{fullName(row) || 'No name'}</span>
                          <span className="line-clamp-1 t-meta break-all text-text-muted">{row.email || 'No email'}</span>
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5">
                          {row.occupation && <IconChip icon={BriefcaseBusiness} tone="bg-primary-600" label={row.occupation} />}
                          {row.role !== 'USER' && <IconChip icon={UserRound} tone="bg-solid-muted" label={ROLE_LABEL[row.role]} />}
                          {row.include && department && <IconChip icon={Building2} tone="bg-coral-500" label={department} />}
                          {row.include && store && !department.includes(store) && <IconChip icon={Store} tone="bg-info" label={store} />}
                        </span>
                        {row.problem && <ImportIssue tone="fix">Row {row.rowIndex}: {row.problem}</ImportIssue>}
                        {!row.problem && row.same && (
                          <ImportIssue tone="check">
                            {row.same.sure ? 'Already in the app as' : 'Looks like'} {[fullName(row.same.person), row.same.person.email, storeNameOf(stores, row.same.person.storeId)].filter(Boolean).join(' · ')}. Tick only if this is someone else.
                          </ImportIssue>
                        )}
                      </ImportPickRow>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </ImportModal>
  );
};
