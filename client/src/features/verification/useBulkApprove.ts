import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useConfirm } from '../../components';
import { runPaced } from './pacedRun';
import type { DecisionRequest, useDeferredDecisions } from './useDeferredDecisions';
import type { useRefreshAfterDecision } from './useRefreshAfterDecision';

interface BulkProgress {
  done: number;
  total: number;
}

export type BulkItem = Pick<DecisionRequest, 'id' | 'run'> & { kind: NonNullable<DecisionRequest['kind']> };

interface Options extends Pick<ReturnType<typeof useDeferredDecisions>, 'hold' | 'release'> {
  refresh: ReturnType<typeof useRefreshAfterDecision>;
}

/** Approves many at once after asking, a few requests at a time. */
export const useBulkApprove = ({ hold, release, refresh }: Options) => {
  const confirm = useConfirm();
  const [bulk, setBulk] = useState<BulkProgress | null>(null);

  const approveMany = useCallback(async (items: readonly BulkItem[], ask: { title: string; description: string }) => {
    if (items.length === 0) return;
    const ok = await confirm({ ...ask, plain: true, variant: 'success', cancelLabel: 'Go back', confirmLabel: items.length === 1 ? 'Approve' : 'Approve all' });
    if (!ok) return;
    const byId = new Map(items.map((item) => [item.id, item]));
    const ids = [...byId.keys()];
    hold(ids);
    setBulk({ done: 0, total: ids.length });
    const { ok: saved, failed } = await runPaced(ids, (id) => byId.get(id)!.run({ keepalive: false }), (done) => setBulk({ done, total: ids.length }));
    try { await refresh(saved.map((id) => ({ id, kind: byId.get(id)!.kind }))); } catch { }
    release(ids);
    setBulk(null);
    if (failed.length === 0) toast.success(`Approved ${saved.length}`);
    else toast.error(`Approved ${saved.length} of ${ids.length}. ${failed.length} could not be saved and are back in the list.`);
  }, [confirm, hold, release, refresh]);

  const progressText = bulk && `Approving ${Math.min(bulk.done + 1, bulk.total)} of ${bulk.total}`;
  return { approveMany, progressText };
};
