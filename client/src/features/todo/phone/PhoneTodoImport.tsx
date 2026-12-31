import { Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, PriorityChip, StatusChip } from '../../../components';
import { useConfirm } from '../../../components/confirmDialog/ConfirmDialog';
import { ImportCheck, ImportDropzone, ImportIssue, ImportNote, ImportPickBar, ImportSteps } from '../../../components/importDialog';
import { PhoneFormGroup } from '../../tasks/phone/form/PhoneFormRow';
import { PRIORITY_MAP } from '../../tasks/taskDisplay';
import { dueLabel } from '../todoDate';
import { TODO_IMPORT_COLUMNS, downloadTemplate, importNoteOf, warningsOf, type ImportDraft, type TodoImport } from '../useTodoImport';
import { PhoneTodoFrame } from './PhoneTodoFrame';

const STEPS = ['Choose file', 'Check'];

const ImportRow = ({ row, onPick }: { row: ImportDraft; onPick: () => void }) => {
  const past = row.pastDue && !row.completed;
  return (
    <li>
      <label className={cn('relative flex cursor-pointer items-start gap-3.5 py-3 pr-4 transition-opacity duration-150', !row.include && 'opacity-55')}>
        <ImportCheck checked={row.include} onChange={onPick} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 break-words t-card font-display font-semibold text-text">{row.text}</span>
          <span className="flex min-w-0 items-center gap-2 t-meta text-text-muted">
            {row.completed ? <StatusChip status="completed" label="Done" /> : (
              <>
                <span className={cn('tabular-nums', past && 'font-semibold text-alert dark:text-danger')}>{row.dueDate ? `${past ? 'Past, ' : ''}${dueLabel(row.dueDate)}` : 'No date'}</span>
                <PriorityChip meta={PRIORITY_MAP[row.priority]} />
              </>
            )}
          </span>
          {warningsOf(row).map((w) => <ImportIssue key={w} tone="check">{w}</ImportIssue>)}
        </span>
      </label>
    </li>
  );
};

/** Bulk import on a phone: choose a file, then tick the rows to add. */
export const PhoneTodoImport = ({ work, onClose }: { work: TodoImport; onClose: () => void }) => {
  const { loaded, rows, chosen, warned, readFile, toggle, setAll, submit, isReading, isAdding, isDirty, addLabel, changeFile } = work;
  const confirm = useConfirm();
  const note = loaded && importNoteOf(loaded);

  const leave = async () => {
    if (isAdding) return;
    const ok = !isDirty || await confirm({
      title: 'Discard changes?',
      description: 'None of these rows will be added.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep checking',
      variant: 'danger',
      plain: true,
    });
    if (ok) onClose();
  };

  return (
    <PhoneTodoFrame
      title="Add from a file"
      description="Upload an Excel or CSV file. You check every row before anything is added."
      leave="close"
      onLeave={() => void leave()}
      footer={loaded ? (
        <>
          <Button size="lg" variant="outline" className="shrink-0 px-4 font-display" disabled={isAdding} onClick={changeFile}>Change file</Button>
          <Button size="lg" className="min-w-0 flex-1 font-display" disabled={!chosen.length} isLoading={isAdding} onClick={submit}>{addLabel}</Button>
        </>
      ) : (
        <Button size="lg" variant="outline" className="w-full font-display" onClick={downloadTemplate}>
          <Download aria-hidden="true" />
          Download template
        </Button>
      )}
    >
      <div className="px-1 pt-1"><ImportSteps steps={STEPS} current={loaded ? 1 : 0} allNames /></div>
      {loaded ? (
        <>
          <div className="px-1">
            <ImportPickBar picked={chosen.length} total={rows.length} issue={warned > 0 ? { tone: 'check', text: `${warned} ${warned === 1 ? 'needs' : 'need'} a look` } : null} onPickAll={setAll} />
          </div>
          {note && <ImportNote>{note}</ImportNote>}
          <ul aria-label="Rows in your file" className="flex flex-col divide-y divide-border/50 overflow-clip rounded-2xl bg-surface pl-4">
            {rows.map((row) => <ImportRow key={row.rowIndex} row={row} onPick={() => toggle(row.rowIndex)} />)}
          </ul>
        </>
      ) : (
        <>
          <ImportDropzone onFile={readFile} reading={isReading} limit="up to 500 rows" className="rounded-2xl bg-surface py-9" />
          <section aria-label="What goes in the sheet" className="flex flex-col gap-1.5">
            <h2 className="px-1 t-meta font-display font-semibold text-text-secondary">What goes in the sheet</h2>
            <PhoneFormGroup>
              {TODO_IMPORT_COLUMNS.map(({ name, required, help }) => (
                <div key={name} className="flex min-h-13 items-center justify-between gap-4 py-2 pr-4">
                  <span className="shrink-0 text-sm font-semibold text-text">{name}</span>
                  <span className="text-right t-meta text-text-muted">{required ? `Needed. ${help}` : help}</span>
                </div>
              ))}
            </PhoneFormGroup>
          </section>
        </>
      )}
    </PhoneTodoFrame>
  );
};
