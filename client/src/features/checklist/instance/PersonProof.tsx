import { FileText, FileUp, ScanLine, X } from 'lucide-react';
import { Badge } from '../../../components/ui/badge';
import { PhotoThumbs } from '../../verification/PhotoThumbs';
import type { ChecklistInstanceItemSubmission, ChecklistInstanceItemSubmissionImage } from '../../../api/checklistInstances';
import type { CaptureMethod } from '../../../api/ticket';
import { AuditCaptureButton } from './ChecklistAuditTicks';
import { UploadingHint } from './CaptureButton';

const MAX_PROOF_FILES = 5;

const toFile = ({ id, url, mimeType, originalFilename }: ChecklistInstanceItemSubmissionImage) => ({ id, url, mimeType, name: originalFilename });

interface PersonProofProps {
  submission: Pick<ChecklistInstanceItemSubmission, 'proofs' | 'excused'>;
  /** The first name of the person checked. */
  name: string;
  editable: boolean;
  uploading: boolean;
  progress: number | null;
  deleting: boolean;
  onFiles: (files: FileList | null, method: CaptureMethod) => void;
  onDelete: (id: string) => void;
}

/** A prescription or other proof of why something is missing. Once the check is approved, the person loses no marks. */
export const PersonProof = ({ submission, name, editable, uploading, progress, deleting, onFiles, onDelete }: PersonProofProps) => {
  const proofs = submission.proofs ?? [];
  if (!editable && proofs.length === 0) return null;
  const room = MAX_PROOF_FILES - proofs.length;
  return (
    <div role="group" aria-label={`Proof for ${name}`} className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 t-meta font-semibold text-text-secondary">
          Doctor’s prescription or other proof{editable && proofs.length === 0 && ' (optional)'}
          {submission.excused && <Badge variant="success">Reason accepted</Badge>}
        </p>
        <p className="t-meta text-text-muted">
          {submission.excused
            ? `${name} loses no marks for what is missing.`
            : proofs.length > 0
              ? `${name} loses no marks once this is approved. Until then it counts as missing.`
              : `With proof, ${name} loses no marks once this is approved. Without it, this counts as missing.`}
        </p>
      </div>
      {proofs.length > 0 && (
        editable ? (
          <ul className="flex flex-wrap gap-3 pt-1">
            {proofs.map((proof) => (
              <li key={proof.id} className="relative">
                <PhotoThumbs files={[toFile(proof)]} label="Proof" />
                <button
                  type="button"
                  onClick={() => onDelete(proof.id)}
                  disabled={deleting}
                  aria-label={`Delete ${proof.originalFilename ?? 'proof'}`}
                  className="absolute -right-2 -top-2 flex size-6 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text-muted outline-none transition-colors duration-150 after:absolute after:-inset-2.5 after:content-[''] hover:border-danger/40 hover:text-danger focus-visible:ring-2 focus-visible:ring-danger/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={12} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <PhotoThumbs files={proofs.map(toFile)} label="Proof" />
      )}
      {editable && room > 0 && (
        <div className="flex items-center gap-2">
          <AuditCaptureButton icon={ScanLine} label="Take photo" live limit={1} accept="image/*" onFiles={onFiles} />
          <AuditCaptureButton icon={FileUp} label="Photo or PDF" live={false} accept="image/*,application/pdf" onFiles={onFiles} />
        </div>
      )}
      {uploading && <UploadingHint progress={progress} />}
    </div>
  );
};

/** On the list a reviewer reads first: whose missing items come with proof. */
export const ProofAttached = ({ submission }: { submission: Pick<ChecklistInstanceItemSubmission, 'proofs' | 'excused'> }) => {
  const proofs = submission.proofs ?? [];
  if (proofs.length === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-text-secondary">
      <FileText size={14} aria-hidden />
      {submission.excused ? 'Proof accepted, no marks lost' : 'Proof attached'}
    </span>
  );
};
