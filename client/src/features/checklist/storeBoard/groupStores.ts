/** One checklist at one store, whatever is counted about it. */
export interface StoreEntry {
  definitionId: string;
  storeId: string;
  name: string;
  storeName: string;
  latestDay: string;
}

/** One checklist, with an entry for each store that fills it. */
export interface StoreGroup<E extends StoreEntry> {
  key: string;
  name: string;
  latestDay: string;
  stores: E[];
}

export const entryKey = ({ definitionId, storeId }: Pick<StoreEntry, 'definitionId' | 'storeId'>): string => `${definitionId}|${storeId}`;

export const sumOf = <K extends string>(entries: readonly Record<K, number>[], count: K): number => entries.reduce((sum, entry) => sum + entry[count], 0);

const nameKey = (name: string): string => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** Checklists of the same name at different stores are one group. Two of the same name at one store are different checklists, so they stay apart. */
export const groupStores = <E extends StoreEntry>(entries: readonly E[]): StoreGroup<E>[] => {
  const byName = new Map<string, E[][]>();
  for (const entry of [...entries].sort((a, b) => a.definitionId.localeCompare(b.definitionId))) {
    const key = nameKey(entry.name);
    const sameName = byName.get(key) ?? [];
    const group = sameName.find((stores) => stores.every((other) => other.storeId !== entry.storeId));
    if (group) group.push(entry);
    else sameName.push([entry]);
    byName.set(key, sameName);
  }
  return [...byName.values()].flat().map((stores) => ({
    key: entryKey(stores[0]),
    name: stores[0].name,
    latestDay: stores.reduce((latest, entry) => (entry.latestDay > latest ? entry.latestDay : latest), stores[0].latestDay),
    stores: stores.sort((a, b) => a.storeName.localeCompare(b.storeName)),
  }));
};
