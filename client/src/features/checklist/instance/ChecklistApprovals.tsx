import { useCallback, useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Check, Rows3, SearchX, Table2 } from 'lucide-react';
import { Button, HodLateBanner, InlineError } from '../../../components';
import { useAuth } from '../../../context/AuthContext';
import { isHeadRole } from '../../../lib/departmentHead';
import { countHodLate, hodWaitOf } from '../../../lib/hodLate';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { useUrlText } from '../../../lib/useUrlText';
import { PhoneEmpty } from '../../tasks/phone/PhoneEmpty';
import { PhoneListRow, PhoneListSection, PhoneListSkeleton } from '../../tasks/phone/PhoneListRow';
import { dayTitle } from '../../verification/checklistSections';
import { RangeFooter } from '../../verification/RangeFooter';
import { responsesPath } from '../../verification/approvalBoard';
import { approveAllAsk, filterWork } from '../../verification/queue/queueWork';
import { useRunsToApprove } from '../../verification/queue/useQueueWork';
import { NO_FILTERS, WorkFilter, filterCount } from '../../verification/queue/WorkFilter';
import { boardFor, checklistGroups, groupLine, type ChecklistGroup, type RunWork } from '../../verification/review/checklistGroups';
import { ChecklistTable } from '../../verification/review/ChecklistTable';
import { RunDetail } from '../../verification/review/RunDetail';
import { RunRow, sentText } from '../../verification/review/RunRow';
import { useChecklistLayout, type ChecklistLayout } from '../../verification/review/useChecklistLayout';
import { useApprovalBoardQuery, useApprovalRange } from '../../verification/useApprovalBoard';
import { useNow, useQueueLookups } from '../../verification/useChecklistQueue';
import { useQueueParams } from '../../verification/useQueueParams';
import { useWorkDecisions } from '../../verification/useWorkDecisions';
import { BottomAction } from '../../workPage/BottomAction';
import { ChoiceButtons } from '../../workPage/form/FormFields';
import { RoundIcon } from '../../workPage/RecordDetail';
import type { PageTabsProps } from '../../workPage/UnderlineTabs';
import { useOpenRecord } from '../../workPage/useOpenRecord';
import { WORK_KIND } from '../../workPage/workKinds';
import { ViewSwitch, type ViewOption } from '../../workPage/ViewSwitch';
import { SplitView, WorkPage } from '../../workPage/WorkPage';
import { WorkToolbar } from '../../workPage/WorkToolbar';
import { useOrgToday } from '../useOrgToday';

const VIEWS = [
  { value: 'checklist', label: 'By checklist' },
  { value: 'day', label: 'By day' },
] as const;

const LAYOUTS: readonly ViewOption<ChecklistLayout>[] = [
  { value: 'list', label: 'List', icon: Rows3 },
  { value: 'table', label: 'Table', icon: Table2 },
];

const byNewestDay = (runs: readonly RunWork[]) => {
  const days = new Map<string, RunWork[]>();
  for (const run of runs) days.set(run.row.dayKey, [...(days.get(run.row.dayKey) ?? []), run]);
  return [...days].sort(([a], [b]) => b.localeCompare(a));
};

/** The tabs of Team approvals, where this is one of them. */
export type ApprovalsTab = 'work' | 'checklists';

interface ChecklistApprovalsProps {
  title?: string;
  /** The tabs of the page this is one tab of. */
  scope?: PageTabsProps<ApprovalsTab>;
  /** Sits before the search on a wide screen. */
  lead?: ReactNode;
}

/** Sent-in checklists waiting for this person, by checklist or by day, with the answers beside them. */
export const ChecklistApprovals = ({ title = 'Checklist approvals', scope, lead }: ChecklistApprovalsProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const now = useNow();
  const today = useOrgToday();
  const { params, patch } = useQueueParams();
  const [search, setSearch] = useUrlText(params.q, useCallback((q: string) => patch({ q }), [patch]));
  const [layout, setLayout] = useChecklistLayout();
  const [days, setDays] = useApprovalRange();
  const board = useApprovalBoardQuery(days);
  const lookups = useQueueLookups();
  const queue = useRunsToApprove(lookups);
  const { heldIds, approve, sendBack, approveAll, progressText } = useWorkDecisions();

  const byDay = params.by === 'day';
  const asTable = layout === 'table' && !isPhone && !byDay;
  const waiting = useMemo(() => queue.work.filter((w) => !heldIds.has(w.id)), [queue.work, heldIds]);
  const shown = useMemo(() => filterWork(waiting, params), [waiting, params]);
  const filters = filterCount(params);
  const needle = params.q.trim();
  const groups = useMemo(() => checklistGroups(shown, boardFor(board.data ?? [], shown, params.q, filters > 0)), [shown, board.data, params.q, filters]);
  const dayGroups = useMemo(() => byNewestDay(shown), [shown]);
  const ordered = useMemo(() => (byDay ? dayGroups.flatMap(([, runs]) => runs) : groups.waiting.flatMap((g) => g.runs)), [byDay, dayGroups, groups]);
  const { record, selectedId, open, close, leave } = useOpenRecord(ordered, params.open);

  const fullScores = ordered.filter((w) => w.row.risk.clean);
  const rest = ordered.length - fullScores.length;
  const restText = rest > 0 ? `The other ${rest} ${rest === 1 ? 'needs' : 'need'} a look first.` : undefined;
  const approveButton = byDay && fullScores.length > 0 && (
    <Button size={isPhone ? 'lg' : 'sm'} className="font-display max-sm:w-full" disabled={!!progressText} onClick={() => void approveAll(fullScores, approveAllAsk(fullScores, 'full score'))}>
      {!isPhone && <Check size={16} aria-hidden="true" />}
      {progressText ?? `Approve ${fullScores.length} full ${fullScores.length === 1 ? 'score' : 'scores'}`}
    </Button>
  );

  const openResponses = (group: ChecklistGroup) => void navigate(responsesPath(group, days));
  const isPending = queue.isPending || board.isPending;
  const failed = queue.failed || (board.isError && !board.data);
  const quiet = groups.allApproved.length + groups.others.length;
  const nothing = !isPending && !failed && ordered.length === 0 && (byDay || quiet === 0);
  const hodLate = countHodLate(isHeadRole(user?.role) ? waiting.map((w) => hodWaitOf(w.since, now)) : []);

  const quietRow = (group: ChecklistGroup) => (
    <PhoneListRow key={group.key} id={group.key} title={group.name} avatar={<RoundIcon icon={WORK_KIND.checklist.icon} tone={WORK_KIND.checklist.tone} />} onOpen={() => openResponses(group)}>
      {groupLine(group)}
    </PhoneListRow>
  );
  const waitingRow = (group: ChecklistGroup) => {
    const bad = group.runs.filter((w) => w.problems > 0).length;
    return (
      <PhoneListRow
        key={group.key}
        id={group.key}
        title={group.name}
        avatar={<RoundIcon icon={WORK_KIND.checklist.icon} tone={WORK_KIND.checklist.tone} />}
        onOpen={() => openResponses(group)}
        action={{ label: 'Review', onClick: () => openResponses(group) }}
      >
        <span>{groupLine(group)}{bad > 0 && <> · <b className="font-semibold whitespace-nowrap text-alert dark:text-danger">{bad} with a problem</b></>}</span>
      </PhoneListRow>
    );
  };
  const runRow = (work: RunWork) => (
    <RunRow
      key={work.id}
      row={work.row}
      title={byDay ? 'checklist' : 'person'}
      line={byDay ? work.person : sentText(work.row, now)}
      selected={work.id === selectedId}
      onOpen={open}
    />
  );

  const list = (
    <>
      {!(nothing && waiting.length === 0) && (
        <div className="flex items-center gap-3">
          <ChoiceButtons options={VIEWS} value={params.by} onPick={(by) => patch({ by })} className="max-sm:flex-1 sm:w-72" />
          {!isPhone && !byDay && quiet + groups.waiting.length > 0 && <ViewSwitch iconOnly label="Lay out the checklists" options={LAYOUTS} value={layout} onPick={setLayout} className="ml-auto" />}
          {!isPhone && approveButton && (
            <div className="ml-auto flex items-center gap-3">
              {restText && <p className="text-sm text-text-muted">{restText}</p>}
              {approveButton}
            </div>
          )}
        </div>
      )}
      <HodLateBanner counts={hodLate} one="checklist" many="checklists" ask="please approve or send back" />
      {failed && <InlineError message="We couldn't load the checklists. Check your connection and try again." onRetry={() => { queue.refetch(); void board.refetch(); }} />}
      {isPending && <PhoneListSkeleton label="Loading checklists" />}

      {nothing && (filters > 0 || needle ? (
        <PhoneEmpty icon={SearchX} title="Nothing matches" text="Try another name, or clear the filter.">
          <Button variant="outline" size="sm" className="mt-3" onClick={() => patch({ ...NO_FILTERS, q: '' })}>Clear</Button>
        </PhoneEmpty>
      ) : (
        <PhoneEmpty icon={Check} tone="done" title="All checked" text="New checklists from your team will show here for you to approve." />
      ))}

      {!isPending && (byDay ? dayGroups.map(([day, runs]) => (
        <PhoneListSection key={day} title={dayTitle(day, today)} count={runs.length}>{runs.map(runRow)}</PhoneListSection>
      )) : asTable ? (ordered.length + quiet > 0 && (
        <>
          <ChecklistTable groups={[...groups.waiting, ...groups.others, ...groups.allApproved]} now={now} onOpen={openResponses} />
          <RangeFooter days={days} loading={board.isPlaceholderData} onChange={setDays} />
        </>
      )) : (
        <>
          {isPhone && groups.waiting.length > 0 && (
            <PhoneListSection title="Waiting for you" count={ordered.length}>{groups.waiting.map(waitingRow)}</PhoneListSection>
          )}
          {!isPhone && groups.waiting.map((group) => (
            <PhoneListSection key={group.key} title={group.name} line={groupLine(group)}>{group.runs.map(runRow)}</PhoneListSection>
          ))}
          {groups.others.length > 0 && <PhoneListSection title="Nothing for you now" count={groups.others.length}>{groups.others.map(quietRow)}</PhoneListSection>}
          {groups.allApproved.length > 0 && <PhoneListSection title="All approved" count={groups.allApproved.length}>{groups.allApproved.map(quietRow)}</PhoneListSection>}
          {quiet > 0 && <RangeFooter days={days} loading={board.isPlaceholderData} onChange={setDays} />}
        </>
      ))}
      {queue.hasMore && <Button variant="outline" size="sm" className="self-center" isLoading={queue.isLoadingMore} onClick={queue.loadMore}>Load more</Button>}
    </>
  );

  return (
    <WorkPage title={title}>
      <WorkToolbar
        scope={scope}
        search={{ value: search, onChange: setSearch, label: 'Search by checklist or person', placeholder: 'Search' }}
        actions={<WorkFilter params={params} patch={patch} work={waiting} lookups={lookups} shown={shown.length} />}
        before={lead}
      />

      {/* A table row is a whole checklist, so there is no one response to open beside it. */}
      {asTable ? <div className="flex flex-col gap-4">{list}</div> : (
        <SplitView
          sideWidth="wide"
          side={record && (
            <RunDetail
              key={record.id}
              row={record.row}
              now={now}
              decision={{
                onApprove: (_, remarks) => { leave(); approve(record, remarks); },
                onSendBack: (_, payload) => { leave(); sendBack(record, payload); },
              }}
              onLeave={close}
            />
          )}
        >
          {list}
        </SplitView>
      )}

      {isPhone && approveButton && <BottomAction note={restText}>{approveButton}</BottomAction>}
    </WorkPage>
  );
};
