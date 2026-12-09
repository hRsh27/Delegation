import type { AnswerMode } from '../../../../api/checklistCreateImport';

export interface AnswerTypeEntry {
  value: AnswerMode;
  // Exactly the text in the template's Answer dropdown (ANSWER_MODE_TEXT on the server).
  sheetText: string;
  // Phone and picker label. The server reads it too, so it can be typed in the sheet.
  short: string;
  hint: string;
}

export const ANSWER_TYPES: readonly AnswerTypeEntry[] = [
  { value: 'YES_PHOTO_NO_REMARKS', sheetText: 'Yes with photo, No with remarks', short: 'Y/N + proof', hint: 'Photo on Yes, remark on No' },
  { value: 'YES_NO', sheetText: 'Yes/No', short: 'Y/N', hint: 'Yes or No only' },
  { value: 'PASS_PHOTO_FAIL_REMARKS', sheetText: 'Pass with photo, Fail with remarks', short: 'Pass/Fail + proof', hint: 'Photo on Pass, remark on Fail' },
  { value: 'PASS_FAIL', sheetText: 'Pass/Fail', short: 'Pass/Fail', hint: 'Pass or Fail only' },
  { value: 'CHECKBOX', sheetText: 'Tick when done', short: 'Tick', hint: 'Tick when done' },
  { value: 'PHOTO_ONLY', sheetText: 'Photo only', short: 'Photo', hint: 'One photo' },
  { value: 'VIDEO', sheetText: 'Video', short: 'Video', hint: 'One short clip' },
  { value: 'TEXT', sheetText: 'Text answer', short: 'Text', hint: 'A typed answer' },
  { value: 'NUMBER', sheetText: 'Number', short: 'Number', hint: 'A reading or count' },
  { value: 'RATING', sheetText: 'Rating 1 to 5', short: 'Rating', hint: '1 to 5 stars' },
  { value: 'DATE_TIME', sheetText: 'Date & time', short: 'Date', hint: 'Date and time' },
  { value: 'SIGNATURE', sheetText: 'Signature', short: 'Sign', hint: 'Signature on screen' },
  { value: 'MULTIPLE_CHOICE', sheetText: 'Multiple choice', short: 'Choice', hint: 'Pick one, needs Options' },
  { value: 'DROPDOWN', sheetText: 'Dropdown', short: 'Dropdown', hint: 'Pick from a list, needs Options' },
];

export const DEFAULT_ANSWER_TYPE = ANSWER_TYPES[0]!;

export const NEEDS_OPTIONS: ReadonlySet<AnswerMode> = new Set(['MULTIPLE_CHOICE', 'DROPDOWN']);

export const NOT_IN_SHEET = {
  full: 'Location, QR / barcode, Cash tally, Audit and Two signatures need setup. Add them in the builder after the import.',
  short: 'Location, QR, Cash, Audit, 2 signs: add in the builder.',
};

export interface TemplateColumn {
  // Exactly the template's header (HEADERS on the server).
  name: string;
  required: boolean;
  help: string;
}

export const TEMPLATE_COLUMNS: readonly TemplateColumn[] = [
  { name: 'Checklist Name', required: true, help: 'Same name and Type = one checklist' },
  { name: 'Type', required: true, help: 'Daily, Weekly, Monthly, Quarterly, Yearly, One time' },
  { name: 'Question', required: true, help: 'One question per row' },
  { name: 'Answer', required: false, help: 'Question type, see below. Empty = Y/N + proof' },
  { name: 'Options', required: false, help: 'Choice and Dropdown only, e.g. Clean | Dirty' },
  { name: 'Person', required: true, help: 'Email or full name' },
  { name: 'Store', required: true, help: 'Store name' },
  { name: 'Time Slot', required: false, help: 'Daily and one time, e.g. 9:00 AM - 11:00 AM' },
  { name: 'Due date', required: false, help: 'First due date, day/month/year. Monthly repeats on that date' },
  { name: 'Shows early (days)', required: false, help: 'Weekly and longer. Empty = 3' },
  { name: 'Can finish late (days)', required: false, help: 'Weekly and longer. Empty = 0' },
];

export const PASTE_PLACEHOLDER = [
  TEMPLATE_COLUMNS.map((c) => c.name).join('\t'),
  'Opening\tDaily\tFloor is clean\tPass/Fail\t\tPerson\tStore\t9 AM - 11 AM\t\t\t',
].join('\n');

// Same split as the server: | ; or new lines, else commas.
export const parseOptions = (text: string): string[] => {
  const parts = /[|;\n]/.test(text) ? text.split(/[|;\n]/) : text.split(',');
  return [...new Set(parts.map((p) => p.trim()).filter(Boolean))].slice(0, 50);
};
