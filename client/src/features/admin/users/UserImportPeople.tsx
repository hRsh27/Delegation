import { CheckCircle2, Download } from 'lucide-react';
import { Button } from '../../../components';
import { ImportNote, ImportPickBar } from '../../../components/importDialog';
import type { AdminUser } from '../../../api/admin';
import { fullName } from './userDisplay';
import { UserImportList } from './UserImportRows';
import { ImportFold } from './UserImportParts';
import { pickedByAll, sectionOf, type PlannedRow, type RowAction, type RowSection } from './userImportPlan';

type Planned = PlannedRow<AdminUser>;

/** What someone has to look at, in full. */
const TO_CHECK: { section: RowSection; title: string }[] = [
  { section: 'blocked', title: 'Can not be added' },
  { section: 'check', title: 'May already be in the app' },
  { section: 'confirm', title: 'Something is different in the app' },
  { section: 'employeeId', title: 'Employee ID not used' },
];

const FINE: { section: RowSection; title: string; hint?: string }[] = [
  { section: 'add', title: 'New people' },
  { section: 'update', title: 'Already in the app', hint: 'Their missing details are filled in.' },
  { section: 'left', title: 'Left, by your file', hint: 'Not added unless you tick them.' },
];

interface UserImportPeopleProps {
  rows: readonly Planned[];
  notes: readonly string[];
  storeOf: (planned: Planned) => string | null;
  /** How someone in the app is told apart: their name, email and store. */
  describe: (person: AdminUser) => string;
  onAction: (rowIndex: number, action: RowAction) => void;
  onPickAll: (picked: boolean) => void;
  onDownloadNew: () => void;
  /** Opens the lists, once someone tries to go on with nobody picked. */
  showAll: boolean;
}

/** The people of the file: those with a problem in full, everyone else as a number that opens. */
export const UserImportPeople = ({ rows, notes, storeOf, describe, onAction, onPickAll, onDownloadNew, showAll }: UserImportPeopleProps) => {
  const inSection = (section: RowSection) => rows.filter((r) => sectionOf(r) === section);
  const list = (title: string, shown: readonly Planned[]) => <UserImportList label={title} rows={shown} storeOf={storeOf} describe={describe} onAction={onAction} />;

  const problems = TO_CHECK.map((s) => ({ ...s, rows: inSection(s.section) })).filter((s) => s.rows.length);
  const fine = FINE.map((s) => ({ ...s, rows: inSection(s.section) })).filter((s) => s.rows.length);
  const same = inSection('done');
  const choosable = rows.filter((r) => r.kind !== 'done');
  const toCheck = rows.filter((r) => r.action === null && ['check', 'confirm'].includes(sectionOf(r))).length;

  return (
    <div className="flex flex-col gap-4">
      {notes.length > 0 && <ImportNote>{notes.join(' ')}</ImportNote>}

      {choosable.length > 0 && (
        <div className="sticky top-0 z-10 -mx-1 -my-2 bg-background px-1 py-1">
          <ImportPickBar
            picked={rows.filter((r) => r.action).length}
            total={choosable.length}
            pickable={choosable.filter((r) => r.action || pickedByAll(r)).length}
            issue={toCheck > 0 ? { tone: 'check', text: `${toCheck} to check` } : null}
            onPickAll={onPickAll}
          />
        </div>
      )}

      {problems.length === 0 && (
        <p className="flex items-center gap-2 t-card font-semibold text-success">
          <CheckCircle2 className="size-5 shrink-0" aria-hidden />
          No problems found in this file.
        </p>
      )}

      {problems.map(({ section, title, rows: shown }) => (
        <section key={section} className="flex flex-col gap-2" aria-label={title}>
          <h3 className="flex items-baseline gap-1.5 t-card font-display font-bold text-text">
            {title}
            <span className="t-meta font-medium tabular-nums text-text-muted">{shown.length}</span>
          </h3>
          {list(title, shown)}
        </section>
      ))}

      {(fine.length > 0 || same.length > 0) && (
        <div className="flex flex-col divide-y divide-border/60">
          {fine.map(({ section, title, hint, rows: shown }) => (
            <ImportFold key={`${section}:${showAll}`} title={title} count={shown.length} hint={hint} startOpen={showAll}>
              <div className="flex flex-col gap-2 pb-3">
                {section === 'add' && (
                  <Button variant="ghost" size="sm" onClick={onDownloadNew} className="self-end pointer-coarse:h-11">
                    <Download size={16} aria-hidden="true" />
                    Download list
                  </Button>
                )}
                {list(title, shown)}
              </div>
            </ImportFold>
          ))}
          {same.length > 0 && (
            <ImportFold title="Nothing to change" count={same.length}>
              <p className="break-words pb-3 text-sm text-text-secondary">{same.map(({ row }) => fullName(row) || row.email).join(', ')}</p>
            </ImportFold>
          )}
        </div>
      )}
    </div>
  );
};
