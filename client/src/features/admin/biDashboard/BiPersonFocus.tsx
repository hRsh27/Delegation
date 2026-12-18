import { ArrowLeft, Building2, Trophy } from 'lucide-react';
import { Avatar } from '../../../components/avatar';
import { Button } from '../../../components';
import { BiPill, ScorePill } from './BiPill';

interface BiPersonFocusProps {
  name: string;
  departmentName?: string;
  score: number | null | undefined;
  /** Their place among the people in view, best first; absent when they have nothing ranked. */
  place?: number;
  ranked: number;
  onBack: () => void;
}

/** Who the page is showing when a person is picked, and the way back to everyone. */
export const BiPersonFocus = ({ name, departmentName, score, place, ranked, onBack }: BiPersonFocusProps) => (
  <section
    className="flex flex-col gap-3 rounded-2xl border border-primary-500/25 bg-primary-500/5 p-4 animate-in fade-in duration-200 motion-reduce:animate-none sm:flex-row sm:items-center sm:p-5 dark:bg-primary-500/10"
    aria-label={`Showing ${name}`}
  >
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Avatar name={name} size="lg" />
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="t-section truncate font-display font-bold text-text">{name}</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {departmentName && <BiPill tone="neutral" icon={Building2}>{departmentName}</BiPill>}
          <ScorePill score={score} suffix="overall" />
          {place != null && <BiPill tone="brand" icon={Trophy}>#{place} of {ranked}</BiPill>}
        </div>
      </div>
    </div>
    <Button type="button" variant="outline" onClick={onBack} className="h-11 shrink-0 gap-1.5 sm:h-9">
      <ArrowLeft className="size-4" aria-hidden />
      Back to everyone
    </Button>
  </section>
);
