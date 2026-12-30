import type { ReactNode } from 'react';
import { BriefcaseBusiness, Building2, Store, UserRound } from 'lucide-react';
import { IconChip, Segmented } from '../../../components';
import { ImportIssue, ImportPickRow } from '../../../components/importDialog';
import type { AdminUser, ImportRole } from '../../../api/admin';
import { fullName } from './userDisplay';
import { ROLE_LABEL } from './userImportDisplay';
import type { PlannedRow, RowAction } from './userImportPlan';

interface UserImportRowProps {
  planned: PlannedRow<AdminUser>;
  role: ImportRole;
  department: string;
  store: string | null;
  /** How someone in the app is told apart: their name, email and store. */
  describe: (person: AdminUser) => string;
  onAction: (action: RowAction) => void;
}

interface FaceProps {
  name: string;
  email: string;
  children: ReactNode;
}

const Face = ({ name, email, children }: FaceProps) => (
  <>
    <span className="flex min-w-0 flex-col">
      <span className="line-clamp-1 t-card font-display font-semibold text-text">{name || 'No name'}</span>
      <span className="line-clamp-1 t-meta break-all text-text-muted">{email || 'No email'}</span>
    </span>
    <span className="flex flex-wrap items-center gap-1.5">{children}</span>
  </>
);

/** Someone in the app who only gets their designation. */
const UpdateRow = ({ planned: { row, person, current, otherName, action }, onAction }: Pick<UserImportRowProps, 'planned' | 'onAction'>) => (
  <ImportPickRow picked={action !== null} onPick={(picked) => onAction(picked ? 'update' : null)}>
    <Face name={fullName(person!)} email={person!.email}>
      <IconChip icon={BriefcaseBusiness} tone="bg-primary-600" label={row.occupation!} />
    </Face>
    {current && <ImportIssue tone="check">Now {current} in the app. Tick to change it to {row.occupation}.</ImportIssue>}
    {otherName && <ImportIssue tone="check">Your file calls this person {fullName(row)}. Tick only if they are the same person.</ImportIssue>}
  </ImportPickRow>
);

const CHOICES = [
  { value: 'skip', label: 'Leave out' },
  { value: 'update', label: 'Same person' },
  { value: 'add', label: 'Someone new', shortLabel: 'New' },
] as const;

/** One person of the file: ticked, left out, or, when they may be in the app already, asked about. */
export const UserImportRow = ({ planned, role, department, store, describe, onAction }: UserImportRowProps) => {
  const { row, kind, action, person, current, problem } = planned;
  if (kind === 'update') return <UpdateRow planned={planned} onAction={onAction} />;

  const face = (
    <Face name={fullName(row)} email={row.email}>
      {row.occupation && <IconChip icon={BriefcaseBusiness} tone="bg-primary-600" label={row.occupation} />}
      {action === 'add' && role !== 'USER' && <IconChip icon={UserRound} tone="bg-solid-muted" label={ROLE_LABEL[role]} />}
      {action === 'add' && department && <IconChip icon={Building2} tone="bg-coral-500" label={department} />}
      {action === 'add' && store && !department.includes(store) && <IconChip icon={Store} tone="bg-info" label={store} />}
    </Face>
  );

  if (kind === 'check' && person) {
    const canUpdate = !!row.occupation && person.isActive && person.role !== 'OWNER';
    const options = CHOICES.filter(({ value }) => value === 'skip' || (value === 'update' ? canUpdate : !problem));
    return (
      <li className="flex flex-col gap-2 rounded-lg border border-border/70 bg-surface p-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          {face}
          <ImportIssue tone="check">Looks like {describe(person)}{current ? `, now ${current}` : ''}.</ImportIssue>
        </div>
        <Segmented
          label={`Who is ${fullName(row)}?`}
          options={options}
          value={action ?? 'skip'}
          onChange={(value) => onAction(value === 'skip' ? null : value)}
          className="w-full whitespace-nowrap sm:w-fit max-sm:[&>button]:flex-1"
        />
      </li>
    );
  }

  return (
    <ImportPickRow picked={action !== null} blocked={kind === 'blocked'} onPick={(picked) => onAction(picked ? 'add' : null)}>
      {face}
      {kind === 'blocked' && <ImportIssue tone="fix">Row {row.rowIndex}: {problem}</ImportIssue>}
    </ImportPickRow>
  );
};
