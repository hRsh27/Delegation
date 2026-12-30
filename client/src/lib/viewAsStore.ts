type Listener = (id: string | null) => void;

const KEY = 'tm-view-as';
const FROM_KEY = 'tm-view-as-from';

const read = (key: string): string | null => {
  try { return sessionStorage.getItem(key); } catch { return null; }
};

const write = (key: string, value: string | null) => {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    return;
  }
};

let currentId: string | null = read(KEY);
const listeners = new Set<Listener>();

export const viewAsStore = {
  get: () => currentId,

  set: (id: string | null) => {
    currentId = id;
    write(KEY, id);
    listeners.forEach((l) => l(id));
  },

  /** The page a preview was opened on, to go back to when it ends. */
  openedOn: () => read(FROM_KEY) ?? '/',
  setOpenedOn: (path: string) => write(FROM_KEY, path),

  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
