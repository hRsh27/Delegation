import type { ReactNode } from 'react';
import { Ban, Forward, PanelRightOpen } from 'lucide-react';
import type { DropdownAction } from '../../../components';
import { DecisionButtons, MoreButton } from '../../../components/detailActions';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WorkPill, type WorkPillTone } from '../../../components/workCard';
import { cn } from '@/lib/utils';
import { roughSpan } from '../../../lib/duration';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneDecision, PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { formatWaiting } from '../../verification/verificationModel';
import { CARD_CLASS } from '@/components/card';

const HOUR_MS = 3_600_000;

/** Calm for a few hours, amber within the day, red once a request has waited a day: the same steps as the old wait chip. */
const waitTone = (hours: number): WorkPillTone => (hours >= 24 ? 'urgent' : hours >= 4 ? 'warning' : 'neutral');

interface RequestCardProps {
  code: string;
  title: string;
  meta: string;
  /** Who asked, with their team, for the phone row. */
  from: { name?: string; team?: string | null };
  waitingSince: string;
  now: number;
  pills?: ReactNode;
  notice?: ReactNode;
  /** One more line on the phone row, such as who else is on it. */
  phoneNote?: string;
  onOpen: () => void;
  onDecline: () => void;
  onApprove: () => void;
  approveLabel: string;
  approving?: boolean;
  onWrongTeam?: () => void;
  busy?: boolean;
  /** Shows the other-team choice on a phone too, for work whose own page does not offer it. */
  phoneMenu?: boolean;
}

/** A new ticket or delegation waiting for the head, drawn like the Tickets and Delegation list cards, with its decision underneath. */
export const RequestCard = ({
  code, title, meta, from, waitingSince, now, pills, notice, phoneNote, onOpen, onDecline, onApprove, approveLabel, approving = false, onWrongTeam, busy = false, phoneMenu = false,
}: RequestCardProps) => {
  const sinceMs = new Date(waitingSince).getTime();
  const hours = (now - sinceMs) / HOUR_MS;
  const isPhone = useIsPhone();
  if (isPhone) {
    return (
      <PhoneListRow
        id={code}
        title={title}
        avatar={<PhoneAvatar name={from.name} />}
        onOpen={onOpen}
        buttons={(
          <>
            {phoneMenu && onWrongTeam && (
              <span className="-ml-13 flex w-11 shrink-0 justify-center">
                <MoreButton title={title} items={[{ label: 'Wrong team, send it on', icon: Forward, onClick: onWrongTeam }]} />
              </span>
            )}
            <PhoneDecision title={title} backLabel="Decline" onBack={onDecline} onApprove={onApprove} approving={approving} busy={busy} />
          </>
        )}
      >
        <span className="break-words">
          {[from.name ?? 'Someone', from.team].filter(Boolean).join(', ')} · <span className={cn('tabular-nums', hours >= 24 && 'font-semibold text-alert dark:text-danger')}>Waiting {roughSpan(now - sinceMs)}</span>
        </span>
        {phoneNote && <span>{phoneNote}</span>}
      </PhoneListRow>
    );
  }

  const more: DropdownAction[] = [
    { label: 'Open details', icon: PanelRightOpen, onClick: onOpen },
    ...(onWrongTeam ? [{ label: 'Wrong team, send it on', icon: Forward, onClick: onWrongTeam }] : []),
  ];

  return (
    <article className={cn(CARD_CLASS, 'flex flex-col gap-3 border border-transparent p-4 transition-colors duration-200 ease-out pointer-fine:hover:border-primary-500/40')}>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-col gap-2 rounded-lg text-left outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={WORK_CODE_CLASS}>{code}</span>
          <span className="ml-auto flex shrink-0">
            <WorkPill label={`Waiting ${formatWaiting(sinceMs, now)}`} tone={waitTone(hours)} />
          </span>
        </span>
        <span className={WORK_CARD_TITLE_CLASS}>{title}</span>
        <span className={WORK_META_CLASS} title={meta}>{meta}</span>
      </button>

      {pills && <div className="flex min-w-0 flex-wrap items-center gap-2">{pills}</div>}
      {notice}

      <div className="mt-auto flex items-center gap-2 border-t border-border/50 pt-3">
        <MoreButton title={title} items={more} />
        <DecisionButtons
          className="flex-1"
          sendBackLabel="Decline"
          sendBackIcon={Ban}
          onSendBack={onDecline}
          onApprove={onApprove}
          approveLabel={approveLabel}
          approving={approving}
          disabled={busy}
        />
      </div>
    </article>
  );
};
