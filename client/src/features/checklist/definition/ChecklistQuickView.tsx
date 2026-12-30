import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../../components/ui/dialog';
import { SlidingTabs, type SlidingTabOption } from '../../../components';
import { cn } from '@/lib/utils';
import { ChecklistIconTile } from './ChecklistIconTile';
import { CHECKLIST_ICON_MAP } from './checklistIconMap';
import { ChecklistBuilder } from './builder/ChecklistBuilder';
import { ChecklistScoreBreakdown } from '../instance/ChecklistScoreBreakdown';
import { smallInverseRateToneClass, smallRateToneClass, plural } from '../checklistDisplay';
import { RevisionLog } from './revisions/RevisionLog';
import { scheduleLabel } from './scheduleLabel';
import type { ChecklistDefinition } from '../../../api/checklistDefinitions';

type QuickTab = 'scores' | 'edit' | 'activity';

const TABS: SlidingTabOption<QuickTab>[] = [
  { value: 'scores', label: 'Scores' },
  { value: 'edit', label: 'Edit' },
  { value: 'activity', label: 'Activity' },
];

interface ChecklistQuickViewProps {
  definition: ChecklistDefinition | null;
  initialTab?: QuickTab;
  onClose: () => void;
}

const StatTile = ({ label, tip, value, tone }: { label: string; tip: string; value: number | null; tone?: string }) => (
  <div title={tip} className="flex min-w-0 flex-col justify-between gap-1 bg-surface p-4">
    <span className="t-meta font-display font-medium text-text-muted">{label}</span>
    <span className={cn('t-stat font-display tabular-nums', value === null ? 'text-text-light' : tone ?? 'text-text')}>
      {value === null ? '—' : `${value}%`}
    </span>
  </div>
);

const ScoresPanel = ({ definition }: { definition: ChecklistDefinition }) => (
  <div className="flex min-w-0 flex-col gap-4">
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border/60 bg-border/60 sm:grid-cols-4">
      <StatTile
        label="Today"
        tip="Done on the current run"
        value={definition.currentRate}
        tone={definition.currentRate === 100 ? 'text-success' : undefined}
      />
      <StatTile
        label="All time"
        tip="Done across every run so far"
        value={definition.completionRate}
        tone={definition.completionRate ? smallRateToneClass(definition.completionRate) : undefined}
      />
      <StatTile label="Photo proof" tip="Photos that passed the check" value={definition.qualityRate} />
      <StatTile
        label="Flagged"
        tip="Answers that were flagged"
        value={definition.issueRate}
        tone={definition.issueRate ? smallInverseRateToneClass(definition.issueRate) : undefined}
      />
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-surface px-4 py-3">
      <p className="min-w-0 t-meta text-text-muted">
        {scheduleLabel(definition)} · {plural(definition.storeIds.length, 'store')} · {plural(definition.items.length, 'question')}
      </p>
      <ChecklistScoreBreakdown definitionId={definition.id} title={definition.name} />
    </div>
  </div>
);

const QuickBody = ({ definition, initialTab, onClose }: { definition: ChecklistDefinition; initialTab: QuickTab; onClose: () => void }) => {
  const [tab, setTab] = useState<QuickTab>(initialTab);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex flex-none flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-border/60 px-4 pb-3 pt-4 sm:px-5 sm:pb-4 sm:pr-16">
        <ChecklistIconTile icon={CHECKLIST_ICON_MAP[definition.icon]} name={definition.name} className="rounded-full" />
        <div className="min-w-0 flex-1 max-sm:pr-10">
          <DialogTitle className="line-clamp-2 t-card font-display font-bold leading-snug text-text" title={definition.name}>
            {definition.name}
          </DialogTitle>
          <DialogDescription className="sr-only">Scores, edit and activity for {definition.name}</DialogDescription>
        </div>
        <SlidingTabs<QuickTab> label="Checklist view" value={tab} options={TABS} onChange={setTab} size="sm" fill="phone" />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        {tab === 'scores' && (
          <div className="p-4 sm:p-5">
            <ScoresPanel definition={definition} />
          </div>
        )}
        {tab === 'edit' && <ChecklistBuilder definitionId={definition.id} onDone={onClose} embedded />}
        {tab === 'activity' && (
          <div className="mx-auto w-full max-w-2xl p-4 sm:p-5">
            <RevisionLog definitionId={definition.id} revisionCount={definition.version - 1} />
          </div>
        )}
      </div>
    </div>
  );
};

export const ChecklistQuickView = ({ definition, initialTab = 'scores', onClose }: ChecklistQuickViewProps) => (
  <Dialog open={definition !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="flex h-[92dvh] w-full min-w-0 sm:w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:p-0 sm:h-[min(90dvh,54rem)] sm:max-w-5xl">
      {definition && <QuickBody key={definition.id} definition={definition} initialTab={initialTab} onClose={onClose} />}
    </DialogContent>
  </Dialog>
);
