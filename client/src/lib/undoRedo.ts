import { toast } from 'sonner';

export interface UndoEntry {
  id: number;
  label: string;
  /** What the change replaced, for places that spell it out. */
  detail?: string;
  /** The page or record the change belongs to, so its own Undo and Redo buttons only touch its own changes. */
  scope?: string;
  /** What to bring back into view when it is undone or redone. */
  targetId?: string;
  /** The part inside it, such as one person on a team check. */
  partId?: string;
  undo: () => Promise<unknown>;
  redo: () => Promise<unknown>;
}

type UndoInput = Omit<UndoEntry, 'id'>;
type Direction = 'undo' | 'redo';

const LIMIT = 30;
const TOAST_ID = 'undo-redo';

let past: UndoEntry[] = [];
let future: UndoEntry[] = [];
let queue: Promise<void> = Promise.resolve();
let seq = 0;
let latest: { partId?: string } | null = null;
const listeners = new Set<() => void>();

const commit = (nextPast: UndoEntry[], nextFuture: UndoEntry[]) => {
  past = nextPast;
  future = nextFuture;
  listeners.forEach((notify) => notify());
};

export const subscribeUndo = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

const lastIn = (stack: UndoEntry[], scope?: string) => stack.findLast((e) => scope === undefined || e.scope === scope) ?? null;

export const nextUndo = (scope?: string) => lastIn(past, scope);
export const nextRedo = (scope?: string) => lastIn(future, scope);

/** The step taken last, a new object each time, so a view can open the part it changed. */
export const latestStep = () => latest;

export const pushUndo = (input: UndoInput): UndoEntry => {
  const entry: UndoEntry = { ...input, id: ++seq };
  commit([...past.slice(1 - LIMIT), entry], []);
  return entry;
};

export const clearUndo = (scope?: string) => {
  const keep = (e: UndoEntry) => scope !== undefined && e.scope !== scope;
  commit(past.filter(keep), future.filter(keep));
};

/** The server said no for good (the run was closed, the record is gone), so trying the same step again can't work. */
const isRefusal = (err: unknown) => err instanceof Error && 'status' in err && [400, 403, 404, 409, 422].includes(Number(err.status));

const without = (stack: UndoEntry[], entry: UndoEntry) => stack.filter((e) => e.id !== entry.id);

/** Moves the entry across first, so the buttons answer at once, and moves it back if saving fails. */
const run = async (entry: UndoEntry, direction: Direction) => {
  const undoing = direction === 'undo';
  latest = { partId: entry.partId };
  if (undoing) commit(without(past, entry), [...future, entry]);
  else commit([...past, entry], without(future, entry));
  try {
    await (undoing ? entry.undo() : entry.redo());
    toast.success(`${undoing ? 'Undone' : 'Redone'}: ${entry.label}`, { id: TOAST_ID });
  } catch (err) {
    const drop = isRefusal(err);
    if (undoing) commit(drop ? past : [...past, entry], without(future, entry));
    else commit(without(past, entry), drop ? future : [...future, entry]);
    toast.error(err instanceof Error && err.message ? err.message : "Couldn't do that. Try again.", { id: TOAST_ID });
  }
};

/** Quick taps wait for each other, so every one takes its own step in order. */
const step = (direction: Direction, pick: () => UndoEntry | null) => {
  queue = queue.then(async () => {
    const entry = pick();
    if (entry) await run(entry, direction);
  });
  return queue;
};

const nextTick = () => new Promise<void>((done) => { setTimeout(done, 0); });

/** A tap on Undo while an answer is still being saved waits for it, so it takes back that answer and not the one before. */
export const holdUndoFor = (save: Promise<unknown>) => {
  const noop = () => undefined;
  queue = queue.then(() => save).then(noop, noop).then(nextTick);
};

/** Every answer and undo given so far has reached the server, or failed. */
export const savesSettled = (): Promise<void> => queue;

export const undoLast = async (scope?: string) => {
  if (!nextUndo(scope)) toast('Nothing to undo', { id: TOAST_ID });
  else await step('undo', () => nextUndo(scope));
};

export const redoLast = async (scope?: string) => {
  if (!nextRedo(scope)) toast('Nothing to redo', { id: TOAST_ID });
  else await step('redo', () => nextRedo(scope));
};

/** The Undo on one message takes back that very change, even when newer ones came after it. */
export const undoEntry = (entry: UndoEntry) => step('undo', () => past.find((e) => e.id === entry.id) ?? null);
