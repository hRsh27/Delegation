import { CheckCircle2, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImportResultProps {
  title: string;
  detail?: string;
  created: number;
  failed: readonly { key: string | number; label: string; message: string }[];
}

const LOOK = {
  done: { box: 'border-success/30 bg-success/5', icon: CheckCircle2, tone: 'text-success' },
  none: { box: 'border-danger/30 bg-danger/5', icon: CircleAlert, tone: 'text-danger' },
} as const;

/** Last step of an import: how many were added, then each row that was not and why. */
export const ImportResult = ({ title, detail, created, failed }: ImportResultProps) => {
  const { box, icon: Icon, tone } = LOOK[created > 0 ? 'done' : 'none'];
  return (
    <div className="flex flex-col gap-4">
      <div className={cn('flex items-start gap-3 rounded-lg border p-4', box)} role="status">
        <Icon className={cn('size-5 shrink-0', tone)} aria-hidden="true" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="t-card font-display font-bold text-text">{title}</p>
          {detail && <p className="t-meta text-text-secondary">{detail}</p>}
        </div>
      </div>
      {failed.length > 0 && (
        <div className="flex flex-col gap-2" role="alert">
          <p className="t-card font-display font-bold text-danger">{failed.length} could not be added</p>
          <ul className="flex flex-col gap-1.5">
            {failed.map((f) => (
              <li key={f.key} className="flex flex-wrap items-baseline gap-x-2 rounded-lg bg-danger/5 px-3 py-2 t-meta">
                <span className="font-display font-semibold text-text">{f.label}</span>
                <span className="min-w-0 text-danger">{f.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
