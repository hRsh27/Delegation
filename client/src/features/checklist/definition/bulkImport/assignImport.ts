import type { SheetColumn } from '../../../../components/importDialog';
import type { ImportStepLabel } from './ImportUploadStep';

// Matches HEADER_ALIASES in the server's checklistBulkImport.service.ts.
export const ASSIGN_COLUMNS: readonly SheetColumn[] = [
  { name: 'Checklist Name', required: true, help: 'Name of a checklist you already have' },
  { name: 'Store', required: true, help: 'Store name' },
  { name: 'Person', required: true, help: 'Email or full name' },
  { name: 'Department', required: false, help: 'For reference only' },
];

export const ASSIGN_STEPS: readonly ImportStepLabel[] = [
  { short: 'Template', full: 'Get the template' },
  { short: 'Fill rows', full: 'One person per row' },
  { short: 'Upload', full: 'Upload and check' },
];

export const ASSIGN_PASTE_PLACEHOLDER = [
  ASSIGN_COLUMNS.map((c) => c.name).join('\t'),
  'Opening\tMain Store\tperson@example.com\tSales',
].join('\n');

const pad2 = (n: number) => String(n).padStart(2, '0');
export const toDateStr = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const parseDateStr = (v: string) => (v ? new Date(`${v}T00:00:00`) : null);
