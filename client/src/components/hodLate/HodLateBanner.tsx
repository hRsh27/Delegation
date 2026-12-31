import { TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HOD_LATE_DAYS, HOD_VERY_LATE_DAYS, type HodLateCounts } from '../../lib/hodLate';
import { Button } from '../button';
import { NoticeBanner } from '../noticeBanner';

interface HodLateBannerProps {
  counts: HodLateCounts;
  one: string;
  many: string;
  /** What the HOD is asked to do. */
  ask?: string;
  action?: { label: string; onClick: () => void };
}

/** Red alert above a list for what the HODs have left waiting too long. Shows nothing when there is none. */
export const HodLateBanner = ({ counts: { late, veryLate }, one, many, ask = 'please approve', action }: HodLateBannerProps) => {
  if (late === 0) return null;
  const solid = veryLate > 0;
  const allVeryLate = veryLate === late;
  const days = allVeryLate ? HOD_VERY_LATE_DAYS : HOD_LATE_DAYS;
  const more = solid && !allVeryLate ? `, ${veryLate} of them more than ${HOD_VERY_LATE_DAYS} days` : '';
  return (
    <NoticeBanner tone="danger" icon={TriangleAlert} className={cn('items-center', solid && 'border-alert bg-alert text-white')}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-1">
        <p className="min-w-0 flex-1 basis-60">
          <span className="font-bold">HOD, {ask}.</span>{' '}
          {late} {late === 1 ? `${one} has` : `${many} have`} waited more than {days} days for the HOD{more}.
        </p>
        {action && (
          <Button size="sm" variant="outline" className={cn('shrink-0 pointer-coarse:h-11', solid && 'border-white bg-white text-alert hover:border-white hover:bg-white/90 hover:text-alert')} onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>
    </NoticeBanner>
  );
};
