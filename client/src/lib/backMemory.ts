const MAX_KEPT = 200;
const kept = new Map<string, unknown>();

/** What a page looked like, by its place in the history. Back returns to the same place; a new visit is a new one. */
export const backMemory = {
  has: (slot: string) => kept.has(slot),
  get: <T>(slot: string) => kept.get(slot) as T | undefined,
  set: (slot: string, value: unknown) => {
    kept.delete(slot);
    kept.set(slot, value);
    if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value!);
  },
};
