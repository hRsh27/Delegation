import { CalendarDays, Download } from 'lucide-react';
import { Button, IconChip, PriorityChip, StatusChip } from '../../components';
import { ImportFooter, ImportModal, ImportIssue, ImportNote, ImportPickBar, ImportPickRow, ImportUpload } from '../../components/importDialog';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PRIORITY_MAP } from '../tasks/taskDisplay';
import { PhoneTodoImport } from './phone/PhoneTodoImport';
import { dueLabel } from './todoDate';
import { TODO_IMPORT_COLUMNS, downloadTemplate, importNoteOf, useTodoImport, warningsOf } from './useTodoImport';

interface TodoImportModalProps {
  onClose: () => void;
}

export const TodoImportModal = ({ onClose }: TodoImportModalProps) => {
  const isPhone = useIsPhone();
  const work = useTodoImport(onClose);
  const { loaded, rows, chosen, warned, readFile, toggle, setAll, submit, isReading, isAdding, isDirty, addLabel, changeFile } = work;
  const note = loaded && importNoteOf(loaded);

  if (isPhone) return <PhoneTodoImport work={work} onClose={onClose} />;

  return (
    <ImportModal
      onClose={onClose}
      title="Add to-dos from a file"
      description={loaded ? loaded.fileName : 'Upload an Excel (.xlsx) or CSV file. You check every row before anything is added.'}
      step={loaded ? 1 : 0}
      steps={['Add rows', 'Check']}
      size="xl"
      dirty={isDirty}
      footer={loaded ? (
        <ImportFooter
          onBack={changeFile}
          label={addLabel}
          onSubmit={submit}
          disabled={!chosen.length}
          isPending={isAdding}
        />
      ) : undefined}
    >
      {!loaded ? (
        <ImportUpload
          onFile={readFile}
          reading={isReading}
          limit="up to 500 rows"
          columns={TODO_IMPORT_COLUMNS}
          actions={(
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download size={16} aria-hidden="true" />
              Download template
            </Button>
          )}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <ImportPickBar
            picked={chosen.length}
            total={rows.length}
            issue={warned > 0 ? { tone: 'check', text: `${warned} ${warned === 1 ? 'needs' : 'need'} a look` } : null}
            onPickAll={setAll}
          />

          {note && <ImportNote>{note}</ImportNote>}

          <ul className="flex flex-col gap-2" aria-label="Rows in your file">
            {rows.map((row) => {
              const past = row.pastDue && !row.completed;
              return (
                <ImportPickRow key={row.rowIndex} picked={row.include} onPick={() => toggle(row.rowIndex)}>
                  <span className="line-clamp-2 t-card font-display font-semibold leading-snug break-words text-text">{row.text}</span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    {row.completed
                      ? <StatusChip status="completed" label="Done" />
                      : <PriorityChip meta={PRIORITY_MAP[row.priority]} />}
                    {row.dueDate && (
                      <IconChip icon={CalendarDays} tone={past ? 'bg-alert' : 'bg-priority-medium'} label={past ? `Past, ${dueLabel(row.dueDate)}` : dueLabel(row.dueDate)} />
                    )}
                  </span>
                  {warningsOf(row).map((w) => <ImportIssue key={w} tone="check">{w}</ImportIssue>)}
                </ImportPickRow>
              );
            })}
          </ul>
        </div>
      )}
    </ImportModal>
  );
};
