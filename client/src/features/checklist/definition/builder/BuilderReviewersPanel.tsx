import { useMemo, type ReactNode } from 'react';
import { BellRing, CheckCheck, Info, ShieldCheck, Undo2, UserRoundX } from 'lucide-react';
import { Button, InlineError, Skeleton } from '../../../../components';
import { cn } from '@/lib/utils';
import type { AssignableUser } from '../../../../api/users';
import type { Department } from '../../../../api/departments';
import type { ChecklistResponseMode } from '../../../../api/checklistDefinitions';
import { useAssignableUsersQuery, useDepartmentsQuery } from '../../hook';
import { ChecklistReviewersField } from '../form/ChecklistReviewersField';
import { SelectedPeopleChips } from '../form/SelectedPeopleChips';
import { approvalPathOf, headDepartmentsOf, type ApprovalPath } from './approvalPath';
import { BuilderColumns, BuilderReveal, BuilderSection } from './BuilderSection';
import { STEPS } from './builderModel';
import { HiddenPeopleNotice } from './HiddenPeopleNotice';
import { joinNames } from './rosterShare';
import { ScheduleNote } from './ScheduleNote';
import { SummaryLine } from './SummaryList';
import { peopleCount, splitByVisible, type StorePeople } from './useStorePeople';

interface BuilderReviewersPanelProps {
  storeIds: string[];
  assigneeIds: string[];
  responseMode: ChecklistResponseMode;
  isCritical: boolean;
  reviewerIds: string[];
  onReviewerIdsChange: (ids: string[]) => void;
  people: StorePeople;
}

const TONE = STEPS[3].tone;
const NO_USERS: AssignableUser[] = [];
const NO_DEPARTMENTS: Department[] = [];

interface StageProps {
  number: number;
  title: string;
  text: string;
  /** Drawn hollow: this step does not happen. */
  skipped?: boolean;
  aside?: ReactNode;
  children?: ReactNode;
}

const Stage = ({ number, title, text, skipped = false, aside, children }: StageProps) => (
  <li className="group flex gap-3">
    <span className="flex shrink-0 flex-col items-center gap-1" aria-hidden="true">
      <span className={cn('flex size-7 items-center justify-center rounded-full border t-meta font-bold tabular-nums transition-colors duration-200 ease-out', skipped ? 'border-border-hover text-text-muted' : cn('border-transparent text-white dark:text-background', TONE))}>{number}</span>
      <span className="w-px flex-1 bg-border group-last:hidden" />
    </span>
    <div className="flex min-w-0 flex-1 flex-col gap-3 pb-5 group-last:pb-0">
      <div className="flex min-h-7 items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h4 className={cn('t-card font-display font-bold leading-7', skipped ? 'text-text-muted' : 'text-text')}>{title}</h4>
          <p className="text-sm text-text-secondary">{text}</p>
        </div>
        {aside}
      </div>
      {children}
    </div>
  </li>
);

const headText = ({ headIds, skipsHead, pcFillsIn }: ApprovalPath, hasPeople: boolean) => {
  if (!hasPeople) return 'Set by the people you pick in the next step.';
  if (skipsHead === 'always') return pcFillsIn ? 'Skipped, because a PC fills it in.' : 'Skipped. A PC or Admin approves it instead.';
  return headIds.length === 1 ? 'They approve it or send it back. Their approval is final.' : 'Any one of them approves it or sends it back. That approval is final.';
};

const noHeadText = (departments: readonly string[]) =>
  `${joinNames(departments)} ${departments.length === 1 ? 'has' : 'have'} no department head, so a PC or Admin approves ${departments.length === 1 ? 'its' : 'their'} checklists.`;

export const BuilderReviewersPanel = ({ storeIds, assigneeIds, responseMode, isCritical, reviewerIds, onReviewerIdsChange, people }: BuilderReviewersPanelProps) => {
  const everyone = useAssignableUsersQuery();
  const { data: departments = NO_DEPARTMENTS } = useDepartmentsQuery();
  const users = everyone.data ?? NO_USERS;
  const { shown: active, hidden: inactive } = splitByVisible(reviewerIds, people.activePersonIds);
  const { shown: fillers } = splitByVisible(assigneeIds, people.storePersonIds);
  const hasPeople = fillers.length > 0;

  const headDepartments = useMemo(() => headDepartmentsOf(departments, !!isCritical), [departments, isCritical]);
  const path = useMemo(
    () => approvalPathOf({ assigneeIds: fillers, reviewerIds, responseMode, storeCount: storeIds.length, headDepartments }, users),
    [fillers, reviewerIds, responseMode, storeIds.length, headDepartments, users],
  );
  const headless = departments.filter((d) => path.headlessDepartmentIds.includes(d.id)).map((d) => d.name);
  const ownNames = users.filter((u) => path.ownReviewerIds.includes(u.id)).map((u) => u.firstName);

  return (
    <BuilderColumns
      label="Good to know"
      aside={
        <BuilderSection title="Good to know" icon={Info} tone={TONE}>
          <ul className="flex flex-col gap-3">
            <SummaryLine icon={CheckCheck}>A PC or Admin can approve it without waiting for the head.</SummaryLine>
            <SummaryLine icon={Undo2}>Sending it back reopens only the questions that need fixing.</SummaryLine>
            <SummaryLine icon={BellRing}>If it waits too long, the people you add here get the reminder.</SummaryLine>
          </ul>
        </BuilderSection>
      }
    >
      <BuilderReveal show={inactive.length > 0}>
        <HiddenPeopleNotice
          message={`${peopleCount(inactive.length)} ${inactive.length === 1 ? 'is' : 'are'} no longer active and can’t approve.`}
          onRemove={() => onReviewerIdsChange(active)}
        />
      </BuilderReveal>
      <BuilderSection title="Who approves it" icon={ShieldCheck} tone={TONE}>
        {everyone.isError && <InlineError message="We couldn’t load the people." onRetry={() => void everyone.refetch()} />}
        <ol className="flex flex-col">
          <Stage number={1} title="Staff send it in" text={hasPeople ? `${peopleCount(fillers.length)} can fill it in.` : 'You pick them in the next step.'} />

          <Stage number={2} title="Department head approves it" text={everyone.isPending ? 'Finding the head…' : headText(path, hasPeople)} skipped={hasPeople && path.skipsHead === 'always'}>
            {everyone.isPending && <Skeleton className="h-8 w-32 rounded-lg" />}
            {path.headIds.length > 0 && <SelectedPeopleChips ids={path.headIds} label="Department heads" />}
            {headless.length > 0 && <ScheduleNote>{noHeadText(headless)}</ScheduleNote>}
          </Stage>

          <Stage
            number={3}
            title="Who else can approve"
            text="Any PC or Admin can approve it when there is no head, or when the head is late. Add anyone else who should."
            aside={reviewerIds.length > 0 && <Button variant="ghost" size="sm" onClick={() => onReviewerIdsChange([])} className="shrink-0 pointer-coarse:min-h-11">Clear all</Button>}
          >
            <ChecklistReviewersField storeIds={storeIds} selected={reviewerIds} onChange={onReviewerIdsChange} />
            {ownNames.length > 0 && (
              <p className="flex items-start gap-1.5 text-sm font-medium text-late" role="status">
                <span className="flex h-lh shrink-0 items-center"><UserRoundX size={16} aria-hidden="true" /></span>
                {joinNames(ownNames)} also {ownNames.length === 1 ? 'fills' : 'fill'} it in, and can’t approve their own.
              </p>
            )}
            {path.pcFillsIn && <ScheduleNote>When a PC fills it in, another PC can’t approve it. An Admin or someone you add can.</ScheduleNote>}
          </Stage>
        </ol>
      </BuilderSection>
    </BuilderColumns>
  );
};
