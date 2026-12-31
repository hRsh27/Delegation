import { useState } from 'react';
import type { SheetColumn } from '../../components/importDialog';
import { downloadBlob, workbookBlob } from '../../lib/exportTable';
import { useImportTodosMutation, useTodoImportPreviewMutation } from './hook';
import type { TodoImportPreview, TodoImportRow } from '../../api/todos';

export type ImportDraft = TodoImportRow & { include: boolean; pastDue: boolean };
type Loaded = Omit<TodoImportPreview, 'rows'> & { rows: ImportDraft[]; fileName: string };

export const TODO_IMPORT_COLUMNS: readonly SheetColumn[] = [
  { name: 'Task', required: true, help: 'One to-do per row' },
  { name: 'Due date', required: false, help: '2026-11-20, 20/11/2026 or 20 Nov' },
  { name: 'Priority', required: false, help: 'Low, Medium or High' },
  { name: 'Done', required: false, help: 'Yes adds it as completed' },
];

const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const downloadTemplate = () =>
  downloadBlob(
    workbookBlob([{
      name: 'To-dos',
      rows: [
        ['Task', 'Due date', 'Priority', 'Done'],
        ['Call the supplier about the late order', isoDay(1), 'High', 'No'],
        ['Update the stock sheet', isoDay(3), 'Medium', 'No'],
      ],
    }]),
    'todo-import-template.xlsx',
  );

export const warningsOf = (row: ImportDraft): string[] => [
  ...(row.dueInvalid ? [`Couldn't read the date "${row.dueText}". It will have no due date.`] : []),
  ...(!row.priorityMatched ? [`"${row.priorityText}" isn't a priority. It will be Medium.`] : []),
  ...(row.textTooLong ? ['Shortened to 500 characters.'] : []),
];

/** Reads a file, holds which rows are picked, and adds them. */
export const useTodoImport = (onClose: () => void) => {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const previewMut = useTodoImportPreviewMutation();
  const importMut = useImportTodosMutation();

  const readFile = (file: File) => {
    previewMut.mutate(file, {
      onSuccess: (data) => {
        const now = Date.now();
        setLoaded({
          ...data,
          fileName: file.name,
          rows: data.rows.map((r) => ({ ...r, include: true, pastDue: !!r.dueDate && new Date(r.dueDate).getTime() < now })),
        });
      },
    });
  };

  const rows = loaded?.rows ?? [];
  const chosen = rows.filter((r) => r.include);
  const warned = rows.filter((r) => warningsOf(r).length > 0).length;

  const toggle = (rowIndex: number) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => (r.rowIndex === rowIndex ? { ...r, include: !r.include } : r)) });
  const setAll = (include: boolean) =>
    setLoaded((prev) => prev && { ...prev, rows: prev.rows.map((r) => ({ ...r, include })) });

  const submit = () => {
    if (!chosen.length) return;
    importMut.mutate(
      chosen.map((r) => ({ text: r.text, completed: r.completed, dueDate: r.dueDate, priority: r.priority })),
      { onSuccess: onClose },
    );
  };

  return {
    loaded, rows, chosen, warned, readFile, toggle, setAll, submit,
    isReading: previewMut.isPending,
    isAdding: importMut.isPending,
    isDirty: !!loaded && !importMut.isSuccess,
    addLabel: chosen.length ? `Add ${chosen.length} ${chosen.length === 1 ? 'to-do' : 'to-dos'}` : 'Pick at least one',
    changeFile: () => setLoaded(null),
  };
};

export type TodoImport = ReturnType<typeof useTodoImport>;

/** What the reader left out of the file, in words. Null when it took everything. */
export const importNoteOf = ({ truncated, skippedEmpty }: Pick<TodoImportPreview, 'truncated' | 'skippedEmpty'>): string | null => {
  const notes = [
    ...(truncated ? ['Only the first 500 rows are shown. Split the file to add the rest.'] : []),
    ...(skippedEmpty > 0 ? [`${skippedEmpty} ${skippedEmpty === 1 ? 'row has' : 'rows have'} no task and ${skippedEmpty === 1 ? 'was' : 'were'} skipped.`] : []),
  ];
  return notes.length ? notes.join(' ') : null;
};
