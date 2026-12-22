import { memo } from 'react';
import { AlertTriangle, CheckCircle2, Copy, CornerUpLeft, Flag, Gauge, History, ImageOff, Ticket, type LucideIcon } from 'lucide-react';
import { IconChip } from '../../components';
import { WorkPill, type WorkPillTone } from '../../components/workCard';
import { cn } from '@/lib/utils';
import type { ChecklistRisk } from './verificationModel';

const complianceTone = (percent: number) => (percent >= 90 ? 'bg-success' : percent >= 70 ? 'bg-warning' : 'bg-danger');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

interface RiskChipsProps {
  risk: ChecklistRisk;
  className?: string;
  hideCompliance?: boolean;
  /** Soft pills, as on the Tickets and Delegation cards, instead of icon chips. */
  soft?: boolean;
}

type Chip = { key: string; icon: LucideIcon; tone: string; pill: WorkPillTone; label: string; title?: string; className?: string };

const chipsOf = (risk: ChecklistRisk, hideCompliance: boolean): Chip[] => {
  const chips: Chip[] = [];
  if (risk.criticalFailed > 0) {
    chips.push({
      key: 'critical', icon: Flag, tone: 'bg-danger', pill: 'danger', className: 'border-danger/40 bg-danger/10',
      label: risk.criticalFailed === 1 ? 'Critical question failed' : `${risk.criticalFailed} critical questions failed`,
      title: 'A question marked critical was not answered acceptably',
    });
  }
  if (!hideCompliance) chips.push({ key: 'compliance', icon: Gauge, tone: complianceTone(risk.compliance ?? 100), pill: 'neutral', label: `Compliance ${risk.compliance ?? 100}%` });
  if (risk.badAnswers > 0) chips.push({ key: 'bad', icon: AlertTriangle, tone: 'bg-warning', pill: 'warning', label: plural(risk.badAnswers, 'bad answer', 'bad answers'), title: 'Answers outside the accepted rule' });
  if (risk.missingPhotos > 0) chips.push({ key: 'missing', icon: ImageOff, tone: 'bg-danger', pill: 'danger', label: plural(risk.missingPhotos, 'missing photo', 'missing photos'), title: 'Questions that need photos and have fewer than required' });
  if (risk.reusedPhotos > 0) chips.push({ key: 'reused', icon: Copy, tone: 'bg-danger', pill: 'danger', label: plural(risk.reusedPhotos, 'reused photo', 'reused photos'), title: 'Photos that look the same as ones uploaded earlier for another question' });
  if (risk.oldPhotos > 0) chips.push({ key: 'old', icon: History, tone: 'bg-warning', pill: 'warning', label: plural(risk.oldPhotos, 'old photo', 'old photos'), title: 'Photos that were taken before this checklist opened' });
  if (risk.weakPhotos > 0) chips.push({ key: 'weak', icon: ImageOff, tone: 'bg-warning', pill: 'warning', label: plural(risk.weakPhotos, 'weak photo', 'weak photos'), title: 'Photos that look blurry, too dark or too bright' });
  if (risk.sentBackTimes > 0) chips.push({ key: 'sentBack', icon: CornerUpLeft, tone: 'bg-danger', pill: 'warning', label: risk.sentBackTimes === 1 ? 'Sent back once' : `Sent back ${risk.sentBackTimes} times`, title: 'Total times questions in this run were sent back' });
  if (risk.ticketsRaised > 0) chips.push({ key: 'tickets', icon: Ticket, tone: 'bg-danger', pill: 'warning', label: plural(risk.ticketsRaised, 'ticket raised', 'tickets raised'), title: 'Tickets raised on answers in this run' });
  if (risk.clean) chips.push({ key: 'clean', icon: CheckCircle2, tone: 'bg-success', pill: 'success', label: 'No issues', title: 'Fully compliant, photos in, never sent back' });
  return chips;
};

export const RiskChips = memo(function RiskChips({ risk, className, hideCompliance = false, soft = false }: RiskChipsProps) {
  const chips = chipsOf(risk, hideCompliance);
  if (soft) {
    if (!chips.length) return null;
    return (
      <div className={cn('flex flex-wrap items-center gap-2', className)}>
        {chips.map((c) => <span key={c.key} title={c.title} className="flex"><WorkPill label={c.label} tone={c.pill} /></span>)}
      </div>
    );
  }
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {chips.map((c) => <IconChip key={c.key} icon={c.icon} tone={c.tone} label={c.label} title={c.title} className={c.className} />)}
    </div>
  );
});
