/** The answer still on its way for each question. */
const saving = new Map<string, Promise<unknown>>();

/** Sends a question's answers one after another, so a quick Yes then No can never arrive the wrong way round. */
export const saveInOrder = <T>(itemId: string, send: () => Promise<T>): Promise<T> => {
  const before = saving.get(itemId);
  const save = before ? before.then(send, send) : send();
  saving.set(itemId, save);
  const settle = () => { if (saving.get(itemId) === save) saving.delete(itemId); };
  save.then(settle, settle);
  return save;
};

/** A later answer to the same question is on its way, so an earlier one that failed must not put the old answer back. */
export const hasNewerSave = (itemId: string): boolean => saving.has(itemId);

/** Puts back only what one answer changed. Every other question, and a photo added meanwhile, stays as it is. */
export const undoAnswer = <Item extends { id: string }>(items: readonly Item[], before: Item, changed: readonly (keyof Item)[]): Item[] =>
  items.map((item) => (item.id === before.id
    ? { ...item, ...Object.fromEntries(changed.map((key) => [key, before[key]])) }
    : item));
