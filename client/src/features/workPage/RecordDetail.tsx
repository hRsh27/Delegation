import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { IconChip } from '../../components';
import { dayFromKey, monthText } from '../../lib/dayText';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { PhonePage } from '../tasks/phone/PhonePage';
import type { PhoneStatus } from '../tasks/phone/phoneTaskDisplay';
import { CARD_CLASS } from '@/components/card';

// eslint-disable-next-line react-refresh/only-export-components
export const useDetailBeside = () => useMediaQuery('(min-width: 1280px)');

interface RecordDetailProps {
  /** Names the page, such as "Leave". */
  title: string;
  description: string;
  onLeave: () => void;
  /** Edit or more: at the end of a phone's top bar, or in the corner beside the list. */
  action?: ReactNode;
  /** At most two buttons. */
  footer?: ReactNode;
  children: ReactNode;
}

/** One record to read and act on: beside the list where there is room, over it as a full page where there is not. */
export const RecordDetail = ({ title, description, onLeave, action, footer, children }: RecordDetailProps) => {
  const beside = useDetailBeside();
  if (!beside) {
    return <PhonePage flush title={title} description={description} leave="back" onLeave={onLeave} action={action} footer={footer}>{children}</PhonePage>;
  }
  return (
    // A tall record scrolls inside itself, and gives way to what sits under it so that is on screen too.
    <section aria-label={`${title}: ${description}`} className={cn(CARD_CLASS, 'relative flex max-h-[calc(100dvh-10rem)] not-last:max-h-[calc(100dvh-17rem)] flex-col overflow-clip')}>
      <div className="flex min-h-0 flex-1 flex-col divide-y divide-border/50 overflow-y-auto overscroll-contain py-2 custom-scrollbar *:shrink-0">{children}</div>
      {action && <div className="absolute top-2 right-2">{action}</div>}
      {footer && <div className="flex shrink-0 gap-2 border-t border-border/60 p-4 [&>button]:h-10 [&>button]:text-sm">{footer}</div>}
    </section>
  );
};

interface RecordHeadProps {
  status: PhoneStatus;
  title: string;
  line: ReactNode;
  children?: ReactNode;
}

export const RecordHead = ({ status, title, line, children }: RecordHeadProps) => (
  <div className="flex flex-col bg-surface px-4 py-3">
    <IconChip icon={status.icon} tone={status.tone} label={status.label} className="self-start" />
    <h2 className="pt-1 t-section font-display font-semibold break-words text-text">{title}</h2>
    <div className="text-sm text-text-muted">{line}</div>
    {children}
  </div>
);

/** A `dl` of `PhoneFact` lines. */
export const RecordFacts = ({ children }: { children: ReactNode }) => <dl className="bg-surface pl-4">{children}</dl>;

export const RecordSection = ({ title, count, className, children }: { title: string; count?: number; className?: string; children: ReactNode }) => (
  <section aria-label={title} className={cn('flex flex-col gap-2 bg-surface px-4 py-3', className)}>
    <h3 className="flex items-baseline justify-between text-sm font-display font-semibold text-text">
      {title}
      {count !== undefined && <span className="font-medium tabular-nums text-text-muted">{count}</span>}
    </h3>
    {children}
  </section>
);

const ROUND_SIZE = {
  xs: 'size-6 [&>svg]:size-3.5',
  sm: 'size-8 [&>svg]:size-4',
  md: 'size-10 [&>svg]:size-5',
};

/** The round icon in front of a row that is about a thing, not a person. */
export const RoundIcon = ({ icon: Icon, tone, size = 'md' }: { icon: PhoneStatus['icon']; tone: string; size?: keyof typeof ROUND_SIZE }) => (
  <span aria-hidden="true" className={cn('flex shrink-0 items-center justify-center rounded-full text-white', ROUND_SIZE[size], tone)}>
    <Icon />
  </span>
);

/** A day as a small calendar leaf. `date` is YYYY-MM-DD, and `on` marks the next one to come. */
export const DateTile = ({ date, on = false }: { date: string; on?: boolean }) => {
  const day = dayFromKey(date);
  return (
    <span aria-hidden="true" className={cn('flex h-11 w-10 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg leading-none', on ? 'bg-primary-600 text-white' : 'bg-coral-50 text-text dark:bg-background')}>
      <span className={cn('t-meta leading-none font-display font-semibold', !on && 'text-text-muted')}>{monthText(day)}</span>
      <span className="text-base leading-none font-display font-bold tabular-nums">{day.getDate()}</span>
    </span>
  );
};
