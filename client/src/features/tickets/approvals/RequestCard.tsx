import type { ReactNode } from 'react';
import { Ban, CircleCheck, Forward, MoreHorizontal, PanelRightOpen } from 'lucide-react';
import { Button, Dropdown, type DropdownAction } from '../../../components';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WORK_NUMBER_CLASS, WorkPill, workNumber, type WorkPillTone } from '../../../components/workCard';
import { haptic } from '../../../lib/haptics';
import { formatWaiting } from '../../verification/verificationModel';

const HOUR_MS = 3_600_000;

/** Calm for a few hours, amber within the day, red once a request has waited a day: the same steps as the old wait chip. */
const waitTone = (hours: number): WorkPillTone => (hours >= 24 ? 'urgent' : hours >= 4 ? 'warning' : 'neutral');

interface RequestCardProps {
  index: number;
  code: string;
  title: string;
  meta: string;
  waitingSince: string;
  now: number;
  pills?: ReactNode;
  notice?: ReactNode;
  onOpen: () => void;
  onDecline: () => void;
  onApprove: () => void;
  approveLabel: string;
  approving?: boolean;
  onWrongTeam?: () => void;
  busy?: boolean;
}

/** A new ticket or delegation waiting for the head, drawn like the Tickets and Delegation list cards, with its decision underneath. */
export const RequestCard = ({
  index, code, title, meta, waitingSince, now, pills, notice, onOpen, onDecline, onApprove, approveLabel, approving = false, onWrongTeam, busy = false,
}: RequestCardProps) => {
  const sinceMs = new Date(waitingSince).getTime();
  const hours = (now - sinceMs) / HOUR_MS;
  const more: DropdownAction[] = [
    { label: 'Open details', icon: PanelRightOpen, onClick: onOpen },
    ...(onWrongTeam ? [{ label: 'Wrong team, send it on', icon: Forward, onClick: onWrongTeam }] : []),
  ];

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-surface p-4 transition-colors duration-200 ease-out pointer-fine:hover:border-primary-500/40">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-col gap-2 rounded-lg text-left outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={WORK_NUMBER_CLASS}>{workNumber(index)}</span>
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

      <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 border-t border-border/50 pt-3 sm:flex sm:justify-end">
        <Dropdown
          align="start"
          title={title}
          items={more}
          trigger={
            <button
              type="button"
              aria-label={`More for ${title}`}
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/70 text-text-secondary outline-none transition-colors duration-150 ease-out hover:border-border-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:mr-auto"
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>
          }
        />
        <Button
          variant="outline"
          onClick={() => { haptic('tap'); onDecline(); }}
          disabled={busy}
          className="h-11 gap-1.5 border-danger/30 font-display font-semibold text-danger hover:border-danger/50 hover:bg-danger/10 hover:text-danger"
        >
          <Ban size={16} aria-hidden="true" />
          Decline
        </Button>
        <Button
          onClick={() => { haptic('tap'); onApprove(); }}
          isLoading={approving}
          disabled={busy}
          className="h-11 gap-1.5 bg-success-strong font-display font-semibold text-white hover:bg-success-strong/90 hover:text-white"
        >
          {!approving && <CircleCheck size={16} aria-hidden="true" />}
          {approveLabel}
        </Button>
      </div>
    </article>
  );
};
