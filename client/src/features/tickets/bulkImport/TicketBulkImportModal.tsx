import { Download } from 'lucide-react';
import { Button, Combobox } from '../../../components';
import {
  FIELD_RING,
  IMPORT_INPUT,
  ImportCards,
  ImportFooter,
  ImportModal,
  ImportIssue,
  ImportLabels,
  ImportLegend,
  ImportPaste,
  ImportPickBar,
  ImportResult,
  ImportUpload,
  blankLabel,
  matchState,
  requiredState,
  type FieldState,
  type ImportColumn,
  type SheetColumn,
} from '../../../components/importDialog';
import { cn } from '@/lib/utils';
import { useIsPhone } from '../../../lib/useMediaQuery';
import type { Priority } from '../../../api/ticket';
import { PhoneTicketImport } from '../phone/PhoneTicketImport';
import { isTatBad, routeOf, type TicketReviewRow } from './ticketImportRows';
import { useTicketImport, type TicketImport } from './useTicketImport';

interface TicketBulkImportModalProps {
  onClose: () => void;
}

const COLUMNS: readonly SheetColumn[] = [
  { name: 'Title', required: true, help: 'One ticket per row' },
  { name: 'Description', required: true, help: 'What is wrong, in a line or two' },
  { name: 'Category', required: false, help: 'Sends it to the right team. Needed if Department is empty' },
  { name: 'Subcategory', required: false, help: 'Only if the category has some' },
  { name: 'Department', required: false, help: 'Needed if Category is empty' },
  { name: 'Person', required: false, help: 'Email or full name' },
  { name: 'Store', required: false, help: 'Store name' },
  { name: 'Priority', required: false, help: 'Low, Medium, High or Critical' },
  { name: 'Due date', required: false, help: 'Empty = the usual time for its category' },
  { name: 'Labels', required: false, help: 'Separate with commas' },
];

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const subcategoryState = (row: TicketReviewRow): FieldState => {
  if (!row.subcategoryId) return 'fix';
  return row.subcategoryConfidence === 'fuzzy' ? 'check' : 'ok';
};

const pasteStatus = (text: string, file: File | null) => {
  if (!text.trim()) return 'With or without the header row';
  return file ? 'Ready to read' : 'Needs at least 1 row';
};

export const TicketBulkImportModal = ({ onClose }: TicketBulkImportModalProps) => {
  const work = useTicketImport();
  const isPhone = useIsPhone();
  if (isPhone) return <PhoneTicketImport work={work} onClose={onClose} />;
  return <TicketImportDialog work={work} onClose={onClose} />;
};

const TicketImportDialog = ({ work, onClose }: { work: TicketImport; onClose: () => void }) => {
  const { lists, rows, summary, pasted, setPasted, pastedFile, options, tagNameById, includedRows, unresolvedCount, canPublish, updateRow } = work;
  const { assignee: assigneeOptions, department: departmentOptions, store: storeOptions, category: categoryOptions, subcategory: subcategoryOptions } = options;

  const ROUTE: Record<ReturnType<typeof routeOf>, (row: TicketReviewRow) => { title: string; by: string } | null> = {
    auto: (row) => ({ title: 'Auto', by: categoryOptions.find((c) => c.value === row.categoryId)?.label ?? 'category' }),
    manual: (row) => ({ title: 'Manual', by: departmentOptions.find((d) => d.value === row.departmentId)?.label ?? 'person chosen' }),
    none: () => null,
  };

  const columns: ImportColumn<TicketReviewRow>[] = [
    {
      key: 'title',
      label: 'Title',
      wide: true,
      render: (row) => (
        <input
          value={row.title}
          onChange={(e) => updateRow(row.rowIndex, { title: e.target.value })}
          disabled={row.excluded}
          placeholder="Title"
          aria-label={`Title, row ${row.rowIndex}`}
          className={cn(IMPORT_INPUT, FIELD_RING[requiredState(row.title)])}
        />
      ),
    },
    {
      key: 'description',
      label: 'Description',
      wide: true,
      render: (row) => (
        <input
          value={row.description}
          onChange={(e) => updateRow(row.rowIndex, { description: e.target.value })}
          disabled={row.excluded}
          placeholder="Description"
          aria-label={`Description, row ${row.rowIndex}`}
          className={cn(IMPORT_INPUT, FIELD_RING[requiredState(row.description)])}
        />
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <>
          <Combobox
            label="Category"
            value={row.categoryId}
            onChange={(v) => updateRow(row.rowIndex, { categoryId: v, categoryConfidence: 'exact', subcategoryId: '', subcategoryConfidence: 'none' })}
            options={categoryOptions}
            emptyOptionLabel={blankLabel(row.raw.categoryName, 'No category', row.categoryConfidence)}
            placeholder={blankLabel(row.raw.categoryName, 'No category', row.categoryConfidence)}
            disabled={row.excluded}
            className={FIELD_RING[matchState(row.categoryId, row.raw.categoryName, row.categoryConfidence)]}
          />
          {row.categoryId && subcategoryOptions.has(row.categoryId) && (
            <Combobox
              label="Subcategory"
              value={row.subcategoryId}
              onChange={(v) => updateRow(row.rowIndex, { subcategoryId: v, subcategoryConfidence: 'exact' })}
              options={subcategoryOptions.get(row.categoryId) ?? []}
              emptyOptionLabel={blankLabel(row.raw.subcategoryName, 'Choose a subcategory', row.subcategoryConfidence)}
              placeholder={blankLabel(row.raw.subcategoryName, 'Choose a subcategory', row.subcategoryConfidence)}
              disabled={row.excluded}
              className={FIELD_RING[subcategoryState(row)]}
            />
          )}
        </>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (row) => (
        <Combobox
          label="Department"
          value={row.departmentId}
          onChange={(v) => updateRow(row.rowIndex, { departmentId: v, departmentConfidence: 'exact' })}
          options={departmentOptions}
          emptyOptionLabel={blankLabel(row.raw.departmentName, 'No department', row.departmentConfidence)}
          placeholder={blankLabel(row.raw.departmentName, 'No department', row.departmentConfidence)}
          disabled={row.excluded}
          className={FIELD_RING[matchState(row.departmentId, row.raw.departmentName, row.departmentConfidence)]}
        />
      ),
    },
    {
      key: 'assignee',
      label: 'Person',
      wide: true,
      className: 'lg:col-span-1',
      render: (row) => (
        <Combobox
          label="Assignee"
          value={row.assigneeId}
          onChange={(v) => updateRow(row.rowIndex, { assigneeId: v, assigneeConfidence: 'exact' })}
          options={assigneeOptions}
          emptyOptionLabel={blankLabel(row.raw.assigneeName, 'Unassigned', row.assigneeConfidence)}
          placeholder={blankLabel(row.raw.assigneeName, 'Unassigned', row.assigneeConfidence)}
          disabled={row.excluded}
          className={FIELD_RING[matchState(row.assigneeId, row.raw.assigneeName, row.assigneeConfidence)]}
        />
      ),
    },
    {
      key: 'store',
      label: 'Store',
      render: (row) => (
        <Combobox
          label="Store"
          value={row.storeId}
          onChange={(v) => updateRow(row.rowIndex, { storeId: v, storeConfidence: 'exact' })}
          options={storeOptions}
          emptyOptionLabel={blankLabel(row.raw.storeName, 'No store', row.storeConfidence)}
          placeholder={blankLabel(row.raw.storeName, 'No store', row.storeConfidence)}
          disabled={row.excluded}
          className={FIELD_RING[matchState(row.storeId, row.raw.storeName, row.storeConfidence)]}
        />
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => (
        <Combobox
          label="Priority"
          value={row.priority}
          onChange={(v) => updateRow(row.rowIndex, { priority: v as Priority })}
          options={PRIORITY_OPTIONS}
          disabled={row.excluded}
        />
      ),
    },
    {
      key: 'tat',
      label: 'TAT (hours)',
      render: (row) => (
        <input
          value={row.tatHours}
          onChange={(e) => updateRow(row.rowIndex, { tatHours: e.target.value, tatHoursInvalid: false })}
          disabled={row.excluded}
          inputMode="decimal"
          placeholder={row.raw.dueDate ? `Due ${row.raw.dueDate}` : 'Default'}
          aria-label={`TAT hours, row ${row.rowIndex}`}
          className={cn(IMPORT_INPUT, FIELD_RING[isTatBad(row) ? 'fix' : 'ok'])}
        />
      ),
    },
    {
      key: 'route',
      label: 'How it goes',
      render: (row) => {
        const route = ROUTE[routeOf(row)](row);
        if (!route) return <ImportIssue tone="fix">Pick a category or team</ImportIssue>;
        return (
          <span className="break-words text-text-muted lg:py-2.5">
            <span className="font-display font-semibold text-text">{route.title}</span> · {route.by}
          </span>
        );
      },
    },
    {
      key: 'labels',
      label: 'Labels',
      render: (row) => (
        <ImportLabels names={row.tagIds.map((id) => tagNameById.get(id)).filter((n): n is string => !!n)} unmatched={row.unmatchedLabelNames} />
      ),
    },
  ];

  const blocker = includedRows.length === 0
    ? 'Every row is left out. Pick at least one to continue.'
    : `Fix ${unresolvedCount} ${unresolvedCount === 1 ? 'row' : 'rows'} to continue. Every ticket needs a category or a team.`;

  const reviewFooter = lists ? (
    <ImportFooter
      onBack={work.changeFile}
      label={work.createLabel}
      onSubmit={work.publish}
      disabled={!canPublish}
      isPending={work.isPublishing}
      blocker={canPublish ? null : blocker}
    />
  ) : undefined;

  return (
    <ImportModal
      onClose={onClose}
      title="Bulk import tickets"
      description="Download the template, fill one ticket per row, then upload it."
      step={summary ? 2 : lists ? 1 : 0}
      dirty={!!lists && !summary}
      footer={summary ? <Button onClick={onClose} className="max-sm:h-11 max-sm:w-full">Done</Button> : reviewFooter}
    >
      {!lists && (
        <ImportUpload
          onFile={work.readFile}
          reading={work.isReading}
          columns={COLUMNS}
          note="The template has dropdown lists for category, team, person and priority."
          actions={(
            <Button variant="outline" size="sm" onClick={work.downloadTemplate} isLoading={work.downloading}>
              {!work.downloading && <Download size={16} aria-hidden="true" />}
              Download template
            </Button>
          )}
        >
          <ImportPaste
            id="ticket-import-paste"
            label="Paste rows from Excel or Google Sheets"
            placeholder="Title, Description, Category, Department, Person, Due date, Priority, Store, Labels"
            value={pasted}
            onChange={setPasted}
            status={pasteStatus(pasted, pastedFile)}
            canRead={!!pastedFile}
            reading={work.isReading}
            onRead={() => pastedFile && work.readFile(pastedFile)}
          />
        </ImportUpload>
      )}

      {lists && !summary && (
        <div className="flex flex-col gap-3">
          <ImportPickBar
            picked={includedRows.length}
            total={rows.length}
            issue={unresolvedCount > 0 ? { tone: 'fix', text: `${unresolvedCount} to fix` } : null}
            onPickAll={work.pickAll}
          />
          <ImportLegend />
          <ImportCards
            label="Tickets in your file"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.rowIndex}
            rowName={(r) => r.title || `row ${r.rowIndex}`}
            isPicked={(r) => !r.excluded}
            onPick={(r, picked) => updateRow(r.rowIndex, { excluded: !picked })}
          />
        </div>
      )}

      {summary && (
        <ImportResult
          created={summary.created}
          title={`${summary.created} ${summary.created === 1 ? 'ticket' : 'tickets'} created`}
          failed={summary.failed.map((f) => ({ key: f.rowIndex, label: `Row ${f.rowIndex}`, message: f.message }))}
        />
      )}
    </ImportModal>
  );
};
