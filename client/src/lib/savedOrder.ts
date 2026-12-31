import { useState } from 'react';

const read = (key: string): string[] => {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

/** What someone may see, in the order they chose. One they never moved keeps its usual place after the one before it. */
export const inChosenOrder = <T extends string>(available: readonly T[], chosen: readonly string[]): T[] => {
  const order = chosen.filter((id): id is T => available.includes(id as T));
  available.forEach((id, i) => {
    if (!order.includes(id)) order.splice(i === 0 ? 0 : order.indexOf(available[i - 1]) + 1, 0, id);
  });
  return order;
};

/** The order after `id` is dropped on the place of `over`. */
export const movedTo = <T extends string>(order: readonly T[], id: T, over: T): T[] => {
  const next = order.filter((other) => other !== id);
  next.splice(order.indexOf(over), 0, id);
  return next;
};

/** The order of cards someone can move, kept on this device. */
export const useSavedOrder = <T extends string>(key: string, available: readonly T[]) => {
  const [state, setState] = useState(() => ({ key, ids: read(key) }));
  const order = inChosenOrder(available, state.key === key ? state.ids : read(key));
  const move = (id: T, over: T) => {
    const ids = movedTo(order, id, over);
    setState({ key, ids });
    try {
      window.localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      return;
    }
  };
  return [order, move] as const;
};
