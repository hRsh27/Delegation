import { useState, type ReactNode } from 'react';
import { PauseCircle, Plus } from 'lucide-react';
import { Button, NoticeBanner, Segmented } from '../../../../../components';
import type { ChecklistResponseMode } from '../../../../../api/checklistDefinitions';
import { ChecklistReviewersField } from '../../form/ChecklistReviewersField';
import { AssignPicker } from '../AssignPicker';
import { countText } from '../countText';
import { HiddenPeopleNotice } from '../HiddenPeopleNotice';
import { useAssignSummary } from '../useAssignSummary';
import { peopleCount, splitByVisible, type StorePeople } from '../useStorePeople';
import { PersonRows } from './PersonRows';
import { PhoneSheet } from './PhoneSheet';

interface BuilderPeoplePhoneProps {
  storeIds: string[];
  assigneeIds: string[];
  onAssigneeIdsChange: (ids: string[]) => void;
  responseMode: ChecklistResponseMode;
  onResponseModeChange: (mode: ChecklistResponseMode) => void;
  reviewerIds: string[];
  onReviewerIdsChange: (ids: string[]) => void;
  people: StorePeople;
  isNew: boolean;
}

const MODE_OPTIONS: { value: ChecklistResponseMode; label: string }[] = [
  { value: 'SHARED', label: 'Shared' },
  { value: 'PER_DEPARTMENT', label: 'Per dept' },
  { value: 'PER_USER', label: 'Per person' },
];

const MODE_HINT: Record<ChecklistResponseMode, string> = {
  SHARED: 'One per store. The first person to finish completes it for everyone.',
  PER_DEPARTMENT: 'Each department fills its own copy.',
  PER_USER: 'Everyone fills their own copy.',
};

const Block = ({ title, count, children }: { title: string; count?: number; children: ReactNode }) => (
  <section aria-label={title} className="flex flex-col gap-2">
    <h3 className="t-section font-display font-bold text-text">
      {title}
      {!!count && <span className="t-meta font-medium tabular-nums text-text-muted"> {count}</span>}
    </h3>
    {children}
  </section>
);

const AddButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <Button variant="outline" onClick={onClick} className="w-full">
    <Plus size={16} aria-hidden="true" />
    {label}
  </Button>
);

/** Who fills it in and who reviews it, on one phone screen. */
export const BuilderPeoplePhone = ({
  storeIds, assigneeIds, onAssigneeIdsChange, responseMode, onResponseModeChange, reviewerIds, onReviewerIdsChange, people, isNew,
}: BuilderPeoplePhoneProps) => {
  const [picking, setPicking] = useState<'assignees' | 'reviewers' | null>(null);
  const { shown, hidden, hiddenMessage, copies } = useAssignSummary({ storeIds, assigneeIds, responseMode, people });
  const { shown: reviewers, hidden: goneReviewers } = splitByVisible(reviewerIds, people.activePersonIds);
  const close = () => setPicking(null);

  return (
    <div className="flex flex-col gap-8">
      <Block title="Who fills it in" count={shown.length}>
        {shown.length === 0 && (
          <NoticeBanner tone="warning" icon={PauseCircle}>Nobody picked yet. It is saved as a draft and goes live when you add people.</NoticeBanner>
        )}
        {hidden.length > 0 && <HiddenPeopleNotice message={hiddenMessage} onRemove={() => onAssigneeIdsChange(shown)} />}
        <PersonRows ids={shown} label="People who fill it in" onRemove={(id) => onAssigneeIdsChange(assigneeIds.filter((a) => a !== id))} />
        <AddButton label="Add people or a department" onClick={() => setPicking('assignees')} />
      </Block>

      <Block title="Copies">
        <Segmented label="How many copies" value={responseMode} onChange={onResponseModeChange} options={MODE_OPTIONS} className="w-full [&_[role=radio]]:flex-1 [&_[role=radio]]:px-2" />
        <p className="text-sm text-text-muted" aria-live="polite">
          {MODE_HINT[responseMode]}
          {copies > 0 && ` That makes ${countText(copies, 'copy', 'copies')} each time.`}
        </p>
      </Block>

      <Block title="Who reviews it" count={reviewers.length}>
        <p className="text-sm text-text-muted">The department head first, then PC. Anyone you add can review too.</p>
        {goneReviewers.length > 0 && (
          <HiddenPeopleNotice
            message={`${peopleCount(goneReviewers.length)} ${goneReviewers.length === 1 ? 'is' : 'are'} no longer active and can't review.`}
            onRemove={() => onReviewerIdsChange(reviewers)}
          />
        )}
        <PersonRows ids={reviewers} label="Reviewers" onRemove={(id) => onReviewerIdsChange(reviewerIds.filter((r) => r !== id))} />
        <AddButton label="Add a reviewer" onClick={() => setPicking('reviewers')} />
      </Block>

      {picking === 'assignees' && (
        <PhoneSheet title="Add people or a department" onClose={close}>
          <AssignPicker storeIds={storeIds} assigneeIds={assigneeIds} onAssigneeIdsChange={onAssigneeIdsChange} people={people} />
        </PhoneSheet>
      )}
      {picking === 'reviewers' && (
        <PhoneSheet title="Add a reviewer" onClose={close}>
          <ChecklistReviewersField hideTitle storeIds={storeIds} selected={reviewerIds} onChange={onReviewerIdsChange} isNew={isNew} />
        </PhoneSheet>
      )}
    </div>
  );
};
