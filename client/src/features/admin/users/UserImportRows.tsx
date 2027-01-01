import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, Segmented, SmoothRows } from '../../../components';
import { ImportCheck, ImportIssue } from '../../../components/importDialog';
import { resolveAvatarUrl } from '../../../lib/uploadsBase';
import type { AdminUser } from '../../../api/admin';
import { fullName } from './userDisplay';
import { canBeSame, type PlannedRow, type RowAction } from './userImportPlan';
import { CARD_CLASS } from '@/components/card';

type Planned = PlannedRow<AdminUser>;

interface FactProps {
  label: string;
  value: string;
  /** What it is in the app now, when saving changes it. */
  before?: string | null;
  strong?: boolean;
}

const Fact = ({ label, value, before, strong = false }: FactProps) => (
  <span className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5">
    <span className="sr-only">{label}: </span>
    {before && (
      <>
        <span className="min-w-0 break-words text-text-muted line-through decoration-text-light"><span className="sr-only">from </span>{before}</span>
        <ArrowRight size={12} className="shrink-0 text-text-light" aria-hidden />
      </>
    )}
    <span className={cn('min-w-0 break-words', (strong || before) && 'font-semibold text-text')}>{value}</span>
  </span>
);

interface PersonProps {
  name: string;
  email: string;
  avatar?: string | null;
  facts: readonly (FactProps | false | null | undefined)[];
  children?: ReactNode;
}

/** Who on the left and what the file says on the right; on a phone one above the other. */
const Person = ({ name, email, avatar, facts, children }: PersonProps) => {
  const shown = facts.filter((f): f is FactProps => !!f);
  return (
    <>
      <Avatar name={name || email || '?'} src={resolveAvatarUrl(avatar)} size="sm" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex min-w-0 flex-col">
            <span className="line-clamp-2 break-words t-card font-display font-semibold leading-snug text-text">{name || 'No name'}</span>
            <span className="line-clamp-1 break-all t-meta text-text-muted">{email || 'No email'}</span>
          </span>
          {shown.length > 0 && (
            <span className="flex flex-wrap gap-x-3 t-meta leading-snug text-text-secondary sm:max-w-1/2 sm:shrink-0 sm:flex-col sm:items-end sm:text-right">
              {shown.map((fact) => <Fact key={fact.label} {...fact} />)}
            </span>
          )}
        </span>
        {children}
      </span>
    </>
  );
};

const CHOICES = [
  { value: 'skip', label: 'Leave out' },
  { value: 'update', label: 'Same person' },
  { value: 'add', label: 'Someone new', shortLabel: 'New' },
] as const;

interface RowProps {
  planned: Planned;
  store: string | null;
  /** How someone in the app is told apart: their name, email and store. */
  describe: (person: AdminUser) => string;
  onAction: (action: RowAction) => void;
}

/** One person of the file: ticked, left out, or, when they may be in the app already, asked about. */
const ImportRow = ({ planned, store, describe, onAction }: RowProps) => {
  const { row, kind, action, person, current, occupation, employeeId, idProblem, otherName, problem } = planned;
  const updating = kind === 'update' && person;

  const who = updating ? (
    <Person
      name={fullName(person)}
      email={person.email}
      avatar={person.avatarUrl}
      facts={[
        occupation ? { label: 'Designation', value: occupation, before: current, strong: true } : !!current && { label: 'Designation', value: current },
        !!employeeId && { label: 'Employee ID', value: employeeId, before: person.employeeId, strong: true },
      ]}
    >
      {current && occupation && !action && !otherName && <ImportIssue tone="check">Tick to change the designation.</ImportIssue>}
      {otherName && <ImportIssue tone="check">Your file calls them {fullName(row)}. Tick only if this is the same person.</ImportIssue>}
      {idProblem && <ImportIssue tone="check">{idProblem}. Their ID stays as it is.</ImportIssue>}
    </Person>
  ) : (
    <Person
      name={fullName(row)}
      email={row.email}
      facts={[
        !!row.occupation && { label: 'Designation', value: row.occupation, strong: true },
        !!row.employeeId && !idProblem && { label: 'Employee ID', value: row.employeeId },
        !!store && { label: 'Store', value: store },
      ]}
    >
      {kind === 'blocked' && <ImportIssue tone="fix">Row {row.rowIndex}: {problem}</ImportIssue>}
      {kind === 'check' && person && <ImportIssue tone="check">Looks like {describe(person)}{current ? `, ${current}` : ''}.</ImportIssue>}
      {idProblem && kind !== 'blocked' && <ImportIssue tone="check">{idProblem}. They get the next free one.</ImportIssue>}
    </Person>
  );

  if (kind === 'check') {
    return (
      <div className="flex flex-col gap-2 py-2.5">
        <div className="flex items-start gap-3">{who}</div>
        <Segmented
          label={`Who is ${fullName(row)}?`}
          options={CHOICES.filter(({ value }) => value === 'skip' || (value === 'update' ? canBeSame(planned) : !problem))}
          value={action ?? 'skip'}
          onChange={(value) => onAction(value === 'skip' ? null : value)}
          className="w-full whitespace-nowrap sm:w-fit max-sm:[&>button]:flex-1"
        />
      </div>
    );
  }

  const blocked = kind === 'blocked';
  const picked = action !== null;
  return (
    <label className={cn('relative flex items-start gap-3 py-2.5 transition-opacity duration-200 ease-out', blocked ? 'cursor-not-allowed' : 'cursor-pointer', !picked && !blocked && 'opacity-70')}>
      {/* The tick sits level with the middle of the photo. */}
      <span className="flex h-8 items-center">
        <ImportCheck checked={picked} disabled={blocked} onChange={(next) => onAction(next ? (updating ? 'update' : 'add') : null)} />
      </span>
      {who}
    </label>
  );
};

interface UserImportListProps extends Pick<RowProps, 'describe'> {
  label: string;
  rows: readonly Planned[];
  storeOf: (planned: Planned) => string | null;
  onAction: (rowIndex: number, action: RowAction) => void;
}

/** One group of people from the file, as rows with a line between them. */
export const UserImportList = ({ label, rows, storeOf, describe, onAction }: UserImportListProps) => (
  <SmoothRows label={label} items={rows} rowKey={({ row }) => row.rowIndex} className={cn(CARD_CLASS, 'flex flex-col divide-y divide-border/60 px-3')}>
    {(planned) => (
      <ImportRow planned={planned} store={storeOf(planned)} describe={describe} onAction={(action) => onAction(planned.row.rowIndex, action)} />
    )}
  </SmoothRows>
);
