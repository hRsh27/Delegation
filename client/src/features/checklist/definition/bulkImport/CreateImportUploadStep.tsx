import { PASTE_PLACEHOLDER } from './answerTypes';
import { ImportUploadStep, type ImportStepLabel } from './ImportUploadStep';
import { TemplateGuide } from './TemplateGuide';

const STEPS: readonly ImportStepLabel[] = [
  { short: 'Template', full: 'Get the template' },
  { short: 'Fill rows', full: 'Fill one row per question' },
  { short: 'Upload', full: 'Upload and review' },
];

interface CreateImportUploadStepProps {
  onFile: (file: File) => void;
  onTemplate: () => void;
  downloading: boolean;
  reading: boolean;
  error: string | null;
}

export const CreateImportUploadStep = (props: CreateImportUploadStepProps) => (
  <ImportUploadStep
    {...props}
    steps={STEPS}
    pasteId="create-import-paste"
    pasteLabel="Paste rows from Excel or Google Sheets, with the header row"
    pastePlaceholder={PASTE_PLACEHOLDER}
    guide={<TemplateGuide />}
  />
);
