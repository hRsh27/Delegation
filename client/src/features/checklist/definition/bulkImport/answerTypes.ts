import {
  CheckCircle2, ShieldCheck, SquareCheck, Camera, Video, AlignLeft, Hash, Star, Calendar, PenLine, List,
  ChevronDownSquare, BadgeCheck, type LucideIcon,
} from 'lucide-react';
import type { AnswerMode } from '../../../../api/checklistCreateImport';

export interface AnswerTypeEntry {
  value: AnswerMode;
  // Exactly the text in the template's Answer dropdown (ANSWER_MODE_TEXT on the server).
  sheetText: string;
  short: string;
  hint: string;
  icon: LucideIcon;
}

export const ANSWER_TYPES: readonly AnswerTypeEntry[] = [
  { value: 'YES_PHOTO_NO_REMARKS', sheetText: 'Yes with photo, No with remarks', short: 'Yes/No + proof', hint: 'Photo on Yes, remark on No. Used when Answer is empty.', icon: BadgeCheck },
  { value: 'YES_NO', sheetText: 'Yes/No', short: 'Yes/No', hint: 'Yes or No, nothing else', icon: CheckCircle2 },
  { value: 'PASS_FAIL', sheetText: 'Pass/Fail', short: 'Pass/Fail', hint: 'Inspection result', icon: ShieldCheck },
  { value: 'CHECKBOX', sheetText: 'Tick when done', short: 'Tick', hint: 'A tick when the task is done', icon: SquareCheck },
  { value: 'PHOTO_ONLY', sheetText: 'Photo only', short: 'Photo', hint: 'One photo as proof', icon: Camera },
  { value: 'VIDEO', sheetText: 'Video', short: 'Video', hint: 'One short clip as proof', icon: Video },
  { value: 'TEXT', sheetText: 'Text answer', short: 'Text', hint: 'A typed answer', icon: AlignLeft },
  { value: 'NUMBER', sheetText: 'Number', short: 'Number', hint: 'A reading or a count', icon: Hash },
  { value: 'RATING', sheetText: 'Rating 1 to 5', short: 'Rating', hint: 'Stars from 1 to 5', icon: Star },
  { value: 'DATE_TIME', sheetText: 'Date & time', short: 'Date & time', hint: 'When something happened', icon: Calendar },
  { value: 'SIGNATURE', sheetText: 'Signature', short: 'Signature', hint: 'One signature on screen', icon: PenLine },
  { value: 'MULTIPLE_CHOICE', sheetText: 'Multiple choice', short: 'Choice', hint: 'Pick one of a few. Fill Options.', icon: List },
  { value: 'DROPDOWN', sheetText: 'Dropdown', short: 'Dropdown', hint: 'Pick one from a list. Fill Options.', icon: ChevronDownSquare },
];

export const NEEDS_OPTIONS: ReadonlySet<AnswerMode> = new Set(['MULTIPLE_CHOICE', 'DROPDOWN']);

export const NOT_IN_SHEET = 'Location, QR / barcode, Cash tally, Audit and Two signatures need extra setup. Add them in the builder after the import.';

// The template's columns, in its order (HEADERS on the server).
export const TEMPLATE_COLUMNS: readonly { name: string; required: boolean; help: string }[] = [
  { name: 'Checklist Name', required: true, help: 'Rows with the same name and Type become one checklist.' },
  { name: 'Type', required: true, help: 'Daily, Weekly, Monthly, Quarterly, Yearly or One time.' },
  { name: 'Question', required: true, help: 'One question per row.' },
  { name: 'Answer', required: false, help: 'The question type, from the list below. Empty means Yes/No + proof.' },
  { name: 'Options', required: false, help: 'Multiple choice and Dropdown only. Separate with |, for example Clean | Dirty.' },
  { name: 'Person', required: true, help: 'Email or full name. Add rows to add people.' },
  { name: 'Store', required: true, help: 'Store name. Add rows to add stores.' },
  { name: 'Time Slot', required: false, help: 'Daily and one-time only, for example 9:00 AM - 11:00 AM.' },
];

export const PASTE_PLACEHOLDER = [
  TEMPLATE_COLUMNS.map((c) => c.name).join('\t'),
  'Opening checklist\tDaily\tFloor is clean\tPass/Fail\t\tPerson name or email\tStore name\t9:00 AM - 11:00 AM',
].join('\n');

// Same split as the server: | ; or new lines, else commas.
export const parseOptions = (text: string): string[] => {
  const parts = /[|;\n]/.test(text) ? text.split(/[|;\n]/) : text.split(',');
  return [...new Set(parts.map((p) => p.trim()).filter(Boolean))].slice(0, 50);
};

export const answerTypeOf = (mode: AnswerMode): AnswerTypeEntry =>
  ANSWER_TYPES.find((t) => t.value === mode) ?? ANSWER_TYPES[0]!;
