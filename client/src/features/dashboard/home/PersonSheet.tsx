import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { PersonAttentionDetail } from '../../../api/exceptions';
import { Button, InlineError, Modal, Skeleton } from '../../../components';
import { clockText, dayText } from '../../../lib/dayText';
import { roughSpan } from '../../../lib/duration';
import { useSharedNow } from '../../../lib/useSharedNow';
import { agoLabel, pctText, remindedRecently } from '../../attention/attentionDisplay';
import { usePersonAttention, useRemindMutation } from '../../attention/useAttention';
import { displayTitle } from '../../checklist/checklistDisplay';
import { useCanOpen, useIsReadOnlyViewer } from '../../owner/useReadOnlyViewer';
import type { WorkKind } from '../../workPage/workKinds';
import type { TeamPeriod } from './teamScores';
import { WorkSheetRow } from './WorkSheetRow';
import { ROW_GROUP_CLASS } from '../../../components/form';

const PERIOD_TEXT: Record<TeamPeriod, string> = { day: 'today', week: 'this week', month: 'this month' };

interface OpenWork {
  id: string;
  kind: WorkKind;
  title: string;
  to: string;
  due: number | null;
}

/** Everything still to finish, the one waiting longest first. */
const openWorkOf = (d: PersonAttentionDetail): OpenWork[] => [
  ...d.tickets.map((t) => ({ id: t.id, kind: 'ticket' as const, title: t.title, to: `/tickets?open=${t.id}`, due: t.tatDueAt ? Date.parse(t.tatDueAt) : null })),
  ...d.delegations.map((t) => ({ id: t.id, kind: 'delegation' as const, title: t.title, to: `/tasks?open=${t.id}`, due: t.dueDate ? Date.parse(t.dueDate) : null })),
  ...d.runs.filter((r) => r.state !== 'submitted').map((r) => ({ id: r.id, kind: 'checklist' as const, title: displayTitle(r.title), to: `/checklists/${r.id}`, due: Date.parse(r.deadline) })),
].sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));

const DueText = ({ due, now }: { due: number | null; now: number }) => {
  if (due === null) return <>No due date</>;
  if (due < now) return <span className="font-semibold text-alert dark:text-danger">{roughSpan(now - due)} late</span>;
  const at = new Date(due);
  return <>Due {at.toDateString() === new Date(now).toDateString() ? clockText(at) : dayText(at)}</>;
};

interface PersonSheetProps {
  personId: string | null;
  score: number | null;
  period: TeamPeriod;
  onClose: () => void;
}

/** What someone still has to do, and a button to remind them. */
export const PersonSheet = ({ personId, score, period, onClose }: PersonSheetProps) => {
  const navigate = useNavigate();
  const now = useSharedNow();
  const readOnly = useIsReadOnlyViewer();
  const canOpen = useCanOpen();
  const { data, isPending, isError, refetch } = usePersonAttention(personId);
  const { mutate: remind, isPending: reminding } = useRemindMutation();
  const work = data ? openWorkOf(data) : [];
  const reminded = !!data && remindedRecently(data.lastRemindedAt, now);

  return (
    <Modal
      open={!!personId}
      onClose={onClose}
      title={data?.name ?? 'Loading'}
      description={[data?.departmentName, score !== null && `${pctText(score)} ${PERIOD_TEXT[period]}`].filter(Boolean).join(' · ')}
      footer={data && !readOnly && (
        <Button disabled={reminded || !data.isActive} isLoading={reminding} onClick={() => remind([data.userId])}>
          <Bell size={16} aria-hidden="true" />
          {reminded && data.lastRemindedAt ? `Reminded ${agoLabel(data.lastRemindedAt, now)}` : 'Send reminder'}
        </Button>
      )}
    >
      {isError && <InlineError message="Couldn't load this person." onRetry={() => void refetch()} />}
      {isPending && <div role="status" aria-label="Loading" className="flex flex-col gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 rounded-lg" />)}</div>}
      {data && !work.length && <p className="py-4 text-sm text-text-muted">Everything is done. Nothing is open.</p>}
      <ul className={ROW_GROUP_CLASS}>
        {work.map(({ id, kind, title, to, due }) => (
          <WorkSheetRow key={id} kind={kind} title={title} onOpen={canOpen(to) ? () => void navigate(to, { viewTransition: true }) : undefined}>
            <DueText due={due} now={now} />
          </WorkSheetRow>
        ))}
      </ul>
    </Modal>
  );
};
