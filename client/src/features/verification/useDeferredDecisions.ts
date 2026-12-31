import { useCallback, useEffect, useRef, useState, type Key } from 'react';
import { toast } from 'sonner';
import { notifyError } from '../../lib/queryHelpers';
import { ApiError } from '../../api/http';
import type { Side } from '../../components';
import type { DecisionKind } from './decisionCache';

const UNDO_WINDOW_MS = 5_000;
const NONE: ReadonlySet<string> = new Set();

const without = (from: ReadonlySet<string>, ids: Iterable<string>): ReadonlySet<string> => {
  const next = new Set(from);
  for (const id of ids) next.delete(id);
  return next.size === 0 ? NONE : next;
};

export interface DecisionRequest {
  id: string;
  kind?: DecisionKind;
  verb: string;
  label: string;
  run: (options: { keepalive: boolean }) => Promise<unknown>;
}

interface Queued {
  request: DecisionRequest;
  timer: number;
  toastId: string | number;
}

interface Options {
  afterSaved?: (request: DecisionRequest) => Promise<unknown> | void;
  delayMs?: number;
}

export const useDeferredDecisions = ({ afterSaved, delayMs = UNDO_WINDOW_MS }: Options = {}) => {
  const [heldIds, setHeldIds] = useState<ReadonlySet<string>>(NONE);
  const queued = useRef(new Map<string, Queued>());
  const sentBack = useRef(new Set<string>());
  const afterSavedRef = useRef(afterSaved);
  useEffect(() => { afterSavedRef.current = afterSaved; });

  const hold = useCallback((ids: string[]) => setHeldIds((prev) => new Set([...prev, ...ids])), []);

  const release = useCallback((ids: string[]) => setHeldIds((prev) => without(prev, ids)), []);

  const fire = useCallback(async (id: string, keepalive: boolean) => {
    const entry = queued.current.get(id);
    if (!entry) return;
    queued.current.delete(id);
    window.clearTimeout(entry.timer);
    toast.dismiss(entry.toastId);
    try {
      await entry.request.run({ keepalive });
      try { await afterSavedRef.current?.(entry.request); } catch { }
    } catch (err) {
      const stale = err instanceof ApiError && (err.status === 409 || err.status === 404);
      if (stale) {
        toast.info(`"${entry.request.label}" was already decided by someone else. The list is up to date now.`);
        try { await afterSavedRef.current?.(entry.request); } catch { }
      } else {
        notifyError(err, `Couldn't save that decision for ${entry.request.label}. It is back in the list.`);
      }
    } finally {
      release([id]);
    }
  }, [release]);

  const undo = useCallback((id: string) => {
    const entry = queued.current.get(id);
    if (!entry) return;
    window.clearTimeout(entry.timer);
    queued.current.delete(id);
    toast.dismiss(entry.toastId);
    release([id]);
  }, [release]);

  const schedule = useCallback((request: DecisionRequest) => {
    if (queued.current.has(request.id)) return;
    if (request.verb === 'Approved') sentBack.current.delete(request.id);
    else sentBack.current.add(request.id);
    hold([request.id]);
    const toastId = toast(`${request.verb} "${request.label}"`, {
      duration: delayMs,
      action: { label: 'Undo', onClick: () => undo(request.id) },
    });
    const timer = window.setTimeout(() => { void fire(request.id, false); }, delayMs);
    queued.current.set(request.id, { request, timer, toastId });
  }, [delayMs, fire, hold, undo]);

  /** The way a decided card leaves its list: on to the next step when approved, back when sent back. */
  const leaveTo = useCallback((id: Key): Side => (sentBack.current.has(String(id)) ? 'left' : 'right'), []);

  const flushAll = useCallback((keepalive: boolean) => {
    for (const id of [...queued.current.keys()]) void fire(id, keepalive);
  }, [fire]);

  useEffect(() => {
    const onVisibility = () => { if (document.visibilityState === 'hidden') flushAll(true); };
    const onPageHide = () => flushAll(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushAll(false);
    };
  }, [flushAll]);

  return { heldIds, schedule, undo, hold, release, flushAll, leaveTo };
};
