import { cn } from '@/lib/utils';
import { WORK_PILL_TONE, type WorkPillTone } from './workPillTone';

export const WorkPill = ({ label, tone, className }: { label: string; tone: WorkPillTone; className?: string }) => (
  <span className={cn('inline-flex h-7 shrink-0 items-center rounded-full px-3 t-meta font-display font-bold', WORK_PILL_TONE[tone], className)}>{label}</span>
);
