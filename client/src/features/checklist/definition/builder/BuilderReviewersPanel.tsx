import { ArrowRight } from 'lucide-react';
import { IconChip } from '../../../../components';
import { ChecklistReviewersField } from '../form/ChecklistReviewersField';
import { BuilderSection } from './BuilderSection';
import { HiddenPeopleNotice } from './HiddenPeopleNotice';
import { peopleCount, splitByVisible, type StorePeople } from './useStorePeople';

interface BuilderReviewersPanelProps {
  storeIds: string[];
  reviewerIds: string[];
  onReviewerIdsChange: (ids: string[]) => void;
  people: StorePeople;
  isNew: boolean;
}

export const BuilderReviewersPanel = ({ storeIds, reviewerIds, onReviewerIdsChange, people, isNew }: BuilderReviewersPanelProps) => {
  const { shown: active, hidden: inactive } = splitByVisible(reviewerIds, people.activePersonIds);
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {inactive.length > 0 && (
        <HiddenPeopleNotice
          message={`${peopleCount(inactive.length)} ${inactive.length === 1 ? 'is' : 'are'} no longer active and can't review.`}
          onRemove={() => onReviewerIdsChange(active)}
        />
      )}
      <BuilderSection title="Who reviews" hint="They approve a filled-in run or send it back.">
        <div className="flex flex-col gap-2 rounded-xl bg-surface-hover/60 p-3">
          <span className="flex flex-wrap items-center gap-2">
            <IconChip icon={false} label="Department head" />
            <ArrowRight size={14} className="text-text-muted" aria-hidden />
            <IconChip icon={false} label="PC" />
          </span>
          <span className="t-meta text-text-muted">A department head sees and approves a run only when picked below. With no head picked, it goes straight to PC.</span>
        </div>
        <ChecklistReviewersField
          hideTitle
          storeIds={storeIds}
          selected={reviewerIds}
          onChange={onReviewerIdsChange}
          isNew={isNew}
        />
      </BuilderSection>
    </div>
  );
};
