import { useState } from 'react';

export type HomeSectionId = 'critical' | 'stats' | 'first' | 'myTeam' | 'teamWeek' | 'soon' | 'streak';

export const HOME_SECTION_LABEL: Record<HomeSectionId, string> = {
  critical: 'Critical checklists',
  stats: 'Numbers today',
  first: 'Most urgent work',
  myTeam: 'My team',
  teamWeek: 'Last 7 days',
  soon: 'Coming up',
  streak: 'Your streak',
};

const IDS = Object.keys(HOME_SECTION_LABEL) as HomeSectionId[];
const storageKey = (userId: string | undefined) => `tm-home-hidden:${userId ?? 'anon'}`;

const readHidden = (key: string): HomeSectionId[] => {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? IDS.filter((id) => parsed.includes(id)) : [];
  } catch {
    return [];
  }
};

const writeHidden = (key: string, hidden: HomeSectionId[]) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(hidden));
  } catch {
    return;
  }
};

export const useHomeLayout = (userId: string | undefined) => {
  const key = storageKey(userId);
  const [state, setState] = useState(() => ({ key, hidden: readHidden(key) }));
  const hidden = state.key === key ? state.hidden : readHidden(key);

  const save = (next: HomeSectionId[]) => {
    writeHidden(key, next);
    setState({ key, hidden: next });
  };

  return {
    isHidden: (id: HomeSectionId) => hidden.includes(id),
    setVisible: (id: HomeSectionId, visible: boolean) =>
      save(visible ? hidden.filter((h) => h !== id) : [...hidden.filter((h) => h !== id), id]),
  };
};
