import { cn } from '@/lib/utils';
import { BADGE_BASE } from '../iconChip';
import { WORK_PILL_TONE, type WorkPillTone } from './workPillTone';

export const WorkPill = ({ label, tone, className }: { label: string; tone: WorkPillTone; className?: string }) => (
  <span className={cn(BADGE_BASE, 'shrink-0 border-transparent', WORK_PILL_TONE[tone], className)}>{label}</span>
);
