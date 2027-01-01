import { ReasonSheet } from '../../components/reasonSheet';
import { SEND_BACK_REASONS } from '../../lib/sendBackReasons';
import { CorrectionDialog } from './CorrectionDialog';
import type { CorrectionItem, SendBackPayload } from './correctionItems';
import type { ReviewDraft } from './useReviewDraft';

interface SendBackWorkProps {
  /** The checklist of the ticket or delegation. Empty when it has none. */
  items: CorrectionItem[];
  person: string;
  draft: ReviewDraft;
  onSend: (payload: SendBackPayload) => void;
}

/** Sends a finished ticket or delegation back: tick what to fix on its checklist, or just give a reason. */
export const SendBackWork = ({ items, person, draft, onSend }: SendBackWorkProps) => {
  const send = (payload: SendBackPayload) => { onSend(payload); draft.reset(); };
  if (items.length > 0) return <CorrectionDialog items={items} assigneeNames={[person]} draft={draft} onSend={send} allowFixBy={false} />;
  if (!draft.sending) return null;
  return (
    <ReasonSheet
      title="What needs fixing?"
      description="The person working on it sees this."
      reasons={SEND_BACK_REASONS}
      placeholder="For example: the photo of the fixed counter is missing."
      confirmLabel="Send back"
      onCancel={() => draft.setSending(false)}
      onConfirm={(note) => send({ itemIds: [], note })}
    />
  );
};
