import { Button } from '../../../components';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { cn } from '@/lib/utils';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { LATE_HEAD, RUN_STATUS } from '../review/runStatus';
import type { HeadNotice } from './pcQueue';
import { CARD_CLASS } from '@/components/card';

interface HeadNoticeRowProps {
  notice: HeadNotice;
  headName: string | undefined;
  /** These are what the page shows now. */
  showing: boolean;
  onToggle: () => void;
}

/** Work a team head has kept waiting, with a way to see it. */
export const HeadNoticeRow = ({ notice, headName, showing, onToggle }: HeadNoticeRowProps) => {
  const isPhone = useIsPhone();
  const { title, team, otherTeams, late, waited } = notice;
  const who = `${[headName, team].filter(Boolean).join(', ')}${otherTeams > 0 ? ` and ${otherTeams} more` : ''}`;
  const avatar = <PhoneAvatar name={headName ?? team} status={late ? LATE_HEAD : RUN_STATUS.with_head} />;
  const line = <span className={cn(late && isPhone && 'font-semibold text-alert dark:text-danger')}>{who} · waiting {waited}</span>;
  const label = showing ? 'Show all' : 'Show them';
  if (isPhone) {
    return <ul className={cn(CARD_CLASS, 'overflow-clip')}><PhoneListRow id="with-head" title={title} avatar={avatar} onOpen={onToggle} action={showing ? { label, onClick: onToggle, quiet: true } : undefined}>{line}</PhoneListRow></ul>;
  }
  return (
    <section aria-label={title} className={cn(CARD_CLASS, 'flex items-center gap-3 p-3 sm:px-4')}>
      {avatar}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="t-card font-display font-semibold text-text">{title}</p>
        <p className="t-meta text-text-muted">{line}</p>
      </div>
      <Button variant="outline" size="sm" className="shrink-0 rounded-full font-display" onClick={onToggle}>{label}</Button>
    </section>
  );
};
