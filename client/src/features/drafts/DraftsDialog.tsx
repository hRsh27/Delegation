import { FileClock } from 'lucide-react';
import { EmptyState, InlineError, Modal, Skeleton } from '../../components';
import type { Draft, DraftKind } from '../../api/drafts';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PhoneDrafts } from './PhoneDrafts';
import { useAskDeleteDraft } from './useAskDeleteDraft';
import { DraftList } from './DraftList';
import { useDraftsQuery } from './hook';

const NOUN: Record<DraftKind, string> = { TICKET: 'ticket', CHECKLIST: 'checklist' };

interface DraftsDialogProps {
  kind: DraftKind;
  open: boolean;
  onClose: () => void;
  onOpenDraft: (draft: Draft) => void;
}

export const DraftsDialog = ({ kind, open, onClose, onOpenDraft }: DraftsDialogProps) => {
  const { data, isPending, isError, refetch } = useDraftsQuery(kind, open);
  const noun = NOUN[kind];
  const isPhone = useIsPhone();
  const askDelete = useAskDeleteDraft(kind);

  if (isPhone) {
    return open && <PhoneDrafts noun={noun} drafts={data} isError={isError} onRetry={() => void refetch()} onOpen={onOpenDraft} onDelete={(draft) => void askDelete(draft)} onLeave={onClose} />;
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      icon={<FileClock className="size-5" />}
      title="Drafts"
      description={`Saved ${noun}s that are not sent yet. Only you can see them.`}
    >
      {isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
        </div>
      ) : isError ? (
        <InlineError message="Couldn't load your drafts." onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <EmptyState
          size="compact"
          icon={FileClock}
          title="No drafts"
          description={`Use Save draft on a new ${noun} when the person it is for is not set up yet.`}
        />
      ) : (
        <DraftList kind={kind} drafts={data} onOpen={onOpenDraft} />
      )}
    </Modal>
  );
};
