import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PHONE_ICON_BUTTON } from '../../../../../components/iconButton';

interface BuilderPhoneHeaderProps {
  name: string;
  step: number;
  stepCount: number;
  stepLabel: string;
  backLabel: string;
  /** Left out in the quick view, which has its own name and close button. */
  onBack?: () => void;
  menu: ReactNode;
}

export const BuilderPhoneHeader = ({ name, step, stepCount, stepLabel, backLabel, onBack, menu }: BuilderPhoneHeaderProps) => {
  const progress = `Step ${step + 1} of ${stepCount} · ${stepLabel}`;
  return (
    <div className="flex min-w-0 items-center gap-1">
      {onBack && (
        <button type="button" onClick={onBack} aria-label={backLabel} className={`-ml-2 ${PHONE_ICON_BUTTON}`}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {onBack && <h1 className="line-clamp-1 break-all t-card font-display font-bold leading-snug text-text">{name}</h1>}
        <p className="t-meta text-text-muted">{progress}</p>
      </div>
      <div className="-mr-2 shrink-0">{menu}</div>
    </div>
  );
};
