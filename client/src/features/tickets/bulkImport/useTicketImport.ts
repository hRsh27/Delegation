import { useMemo, useState } from 'react';
import { importPersonOptions } from '../../../components/userMultiSelect/people';
import { notifyError } from '../../../lib/queryHelpers';
import { ticketBulkImportApi, type TicketBulkImportPreviewResponse, type TicketBulkImportSummary } from '../../../api/ticketBulkImport';
import { useTicketBulkImportPreviewMutation, useTicketBulkImportPublishMutation } from '../hook';
import { pastedRowsToCsvFile } from './pasteRows';
import { isRowResolved, toApplyRow, toReviewRow, type TicketReviewRow } from './ticketImportRows';

/** Everything an import of tickets keeps while it goes from a file, to checked rows, to a result. */
export const useTicketImport = () => {
  const [lists, setLists] = useState<Omit<TicketBulkImportPreviewResponse, 'rows'> | null>(null);
  const [rows, setRows] = useState<TicketReviewRow[]>([]);
  const [summary, setSummary] = useState<TicketBulkImportSummary | null>(null);
  const [pasted, setPasted] = useState('');
  const [downloading, setDownloading] = useState(false);
  const previewMutation = useTicketBulkImportPreviewMutation();
  const publishMutation = useTicketBulkImportPublishMutation();

  const pastedFile = useMemo(() => pastedRowsToCsvFile(pasted), [pasted]);
  const assigneeOptions = useMemo(() => importPersonOptions(lists?.assignableUsers ?? []), [lists]);
  const departmentOptions = useMemo(() => (lists?.departments ?? []).map((d) => ({ value: d.id, label: d.name })), [lists]);
  const storeOptions = useMemo(() => (lists?.stores ?? []).map((s) => ({ value: s.id, label: s.name })), [lists]);
  const categoryOptions = useMemo(() => (lists?.categories ?? []).map((c) => ({ value: c.id, label: c.name })), [lists]);
  const subcategoryOptions = useMemo(
    () => new Map((lists?.categories ?? []).filter((c) => c.subcategories.length).map((c) => [c.id, c.subcategories.map((s) => ({ value: s.id, label: s.name }))])),
    [lists],
  );
  const tagNameById = useMemo(() => new Map((lists?.tags ?? []).map((t) => [t.id, t.name])), [lists]);

  const readFile = (file: File) => {
    previewMutation.mutate(file, {
      onSuccess: ({ rows: read, ...rest }) => {
        setLists(rest);
        setRows(read.map(toReviewRow));
      },
    });
  };

  const downloadTemplate = async () => {
    setDownloading(true);
    try {
      await ticketBulkImportApi.downloadTemplate();
    } catch (err) {
      notifyError(err, "Couldn't download the template. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  const needsSubcategory = (categoryId: string) => subcategoryOptions.has(categoryId);
  const includedRows = rows.filter((r) => !r.excluded);
  const unresolvedCount = includedRows.filter((r) => !isRowResolved(r, needsSubcategory)).length;

  return {
    lists,
    rows,
    summary,
    pasted,
    setPasted,
    pastedFile,
    options: { assignee: assigneeOptions, department: departmentOptions, store: storeOptions, category: categoryOptions, subcategory: subcategoryOptions },
    tagNameById,
    needsSubcategory,
    includedRows,
    unresolvedCount,
    canPublish: includedRows.length > 0 && unresolvedCount === 0,
    createLabel: `Create ${includedRows.length || ''} ${includedRows.length === 1 ? 'ticket' : 'tickets'}`,
    readFile,
    isReading: previewMutation.isPending,
    downloadTemplate: () => void downloadTemplate(),
    downloading,
    updateRow: (rowIndex: number, patch: Partial<TicketReviewRow>) =>
      setRows((prev) => prev.map((r) => (r.rowIndex === rowIndex ? { ...r, ...patch } : r))),
    pickAll: (picked: boolean) => setRows((prev) => prev.map((r) => ({ ...r, excluded: !picked }))),
    changeFile: () => setLists(null),
    publish: () => publishMutation.mutate({ rows: includedRows.map(toApplyRow) }, { onSuccess: setSummary }),
    isPublishing: publishMutation.isPending,
  };
};

export type TicketImport = ReturnType<typeof useTicketImport>;
