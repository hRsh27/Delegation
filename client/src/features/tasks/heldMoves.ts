import { useSyncExternalStore } from 'react';
import type { Task } from '../../api/task';

type Status = Task['status'];

interface HeldMove {
  to: Status;
  send: () => Promise<unknown>;
  timer: ReturnType<typeof setTimeout>;
  /** Set once it is on its way to the server and can no longer be undone. */
  sending?: Promise<boolean>;
}

/** How long a change can still be undone. */
export const HOLD_MS = 5000;

const held = new Map<string, HeldMove>();
const listeners = new Set<() => void>();
let statuses: ReadonlyMap<string, Status> = new Map();

const flushAll = () => { for (const id of [...held.keys()]) void flushMove(id); };
const onVisibility = () => { if (document.visibilityState === 'hidden') flushAll(); };

const publish = () => {
  statuses = new Map([...held].map(([id, move]) => [id, move.to]));
  if (held.size) document.addEventListener('visibilitychange', onVisibility);
  else document.removeEventListener('visibilitychange', onVisibility);
  listeners.forEach((notify) => notify());
};

const drop = (id: string, move: HeldMove) => {
  if (held.get(id) !== move) return;
  held.delete(id);
  publish();
};

/**
 * Shows a new status at once and sends it a few seconds later, so it can be undone.
 * Front-line staff cannot move work back on the server, so an undo after sending would be refused.
 */
export const holdMove = (id: string, to: Status, send: () => Promise<unknown>) => {
  clearTimeout(held.get(id)?.timer);
  held.set(id, { to, send, timer: setTimeout(() => void flushMove(id), HOLD_MS) });
  publish();
};

export const undoMove = (id: string) => {
  const move = held.get(id);
  if (!move || move.sending) return;
  clearTimeout(move.timer);
  drop(id, move);
};

/** Sends a held change now. False means it failed, so nothing that builds on it should be sent. */
export const flushMove = (id: string): Promise<boolean> => {
  const move = held.get(id);
  if (!move) return Promise.resolve(true);
  clearTimeout(move.timer);
  move.sending ??= move.send().then(() => true, () => false).finally(() => drop(id, move));
  return move.sending;
};

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
};
const getStatuses = () => statuses;

export const useHeldStatuses = () => useSyncExternalStore(subscribe, getStatuses);

export const withHeldStatus = (task: Task, heldStatuses: ReadonlyMap<string, Status>): Task => {
  const status = heldStatuses.get(task.id);
  return status && status !== task.status ? { ...task, status } : task;
};
