import { useCallback } from 'react';
import { approveRun, approveTaskRun, approveTicketRun, rejectTaskRun, rejectTicketRun, sendBackRun, type ItemRemark } from './decisionRequests';
import type { SendBackPayload } from './correctionItems';
import type { DecisionKind } from './decisionCache';
import type { QueueWork } from './queue/queueWork';
import { useBulkApprove, type BulkItem } from './useBulkApprove';
import { useDeferredDecisions } from './useDeferredDecisions';
import { useRefreshAfterDecision } from './useRefreshAfterDecision';

const KIND: Record<QueueWork['kind'], DecisionKind> = { checklist: 'checklist', ticket: 'ticket', delegation: 'task' };

const approveRequest = ({ kind, id }: QueueWork, remarks?: ItemRemark[]) =>
  (kind === 'checklist' ? approveRun(id, remarks) : kind === 'ticket' ? approveTicketRun(id) : approveTaskRun(id));

const sendBackRequest = ({ kind, id }: QueueWork, payload: SendBackPayload) => {
  if (kind === 'checklist') return sendBackRun(id, payload);
  const photoOnlyItemIds = payload.photoOnlyItemIds ?? [];
  const correction = { correctionItemIds: payload.itemIds.filter((item) => !photoOnlyItemIds.includes(item)), photoOnlyItemIds };
  return (kind === 'ticket' ? rejectTicketRun : rejectTaskRun)(id, payload.note.trim(), correction);
};

const bulkItem = (work: QueueWork): BulkItem => ({ id: work.id, kind: KIND[work.kind], run: approveRequest(work) });

/** Approve and send back for any kind of finished work, each with a few seconds to undo. */
export const useWorkDecisions = () => {
  const refresh = useRefreshAfterDecision();
  const { heldIds, schedule, hold, release } = useDeferredDecisions({ afterSaved: refresh });
  const { approveMany, progressText } = useBulkApprove({ hold, release, refresh });

  const approve = useCallback((work: QueueWork, remarks?: ItemRemark[]) => {
    schedule({ id: work.id, kind: KIND[work.kind], verb: 'Approved', label: work.title, run: approveRequest(work, remarks) });
  }, [schedule]);

  const sendBack = useCallback((work: QueueWork, payload: SendBackPayload) => {
    schedule({ id: work.id, kind: KIND[work.kind], verb: 'Sent back', label: work.title, done: `Sent back to ${work.person}`, run: sendBackRequest(work, payload) });
  }, [schedule]);

  const approveAll = useCallback((work: readonly QueueWork[], ask: { title: string; description: string }) => approveMany(work.map(bulkItem), ask), [approveMany]);

  return { heldIds, approve, sendBack, approveAll, progressText };
};
