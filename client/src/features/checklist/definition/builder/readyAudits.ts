import { emptyItemDraft } from '../itemDraft';
import { BLANK_SNAPSHOT, type BuilderSnapshot } from './builderModel';

interface ReadyAudit {
  name: string;
  /** One question per uniform, with what to tick on it. It checks everyone whose occupation has the same name. */
  lists: ReadonlyArray<{ label: string; items: readonly string[] }>;
}

export const READY_AUDITS = {
  uniform: {
    name: 'Uniform Audit',
    lists: [
      { label: 'Sadri Boys', items: ['Boys uniform', 'Hair proper', 'Trimmed/Clean beard', 'Badge', 'Cleanliness of shirt colour and sleeves', 'Ironed pant/Sadri/Shirt', 'Polished shoes', 'Black socks', 'Belt', 'Hanky'] },
      { label: 'Saree Girls', items: ['Hair tied properly with juda net', 'Eyeliner/Kajal', 'Same lip shade', 'Pearl earring', 'Pearl mala', 'Badge', 'Ironed saree/Coat/Suit', 'Nail paint', 'Black socks', 'Black shoes'] },
      { label: 'Coat Suit Boys', items: ['Hair proper', 'Trimmed/Clean beard', 'Badge', 'Cleanliness of shirt colour and sleeves', 'Tie & pocket square', 'Ironed pant/Coat/Shirt', 'Polished shoes', 'Black socks', 'Belt', 'Hanky'] },
      { label: 'Coat Suit Girls', items: ['Ponytail', 'Eyeliner/Kajal', 'Same lip shade', 'Pearl earring/Gold earring', 'Badge', 'Ironed pant/Coat/Shirt', 'Nail paint', 'Black socks', 'Black shoes', 'Belt'] },
      { label: 'Security', items: ['Black security uniform', 'Badge', 'Black socks', 'Black shoes', 'Gun with licence'] },
      { label: 'Housekeeping', items: ['Ironed suit/Dupatta/Sweater', 'Hair tied properly with juda net', 'Nails properly clean', 'Badge', 'Black socks/Socks', 'Eyeliner/Kajal'] },
    ],
  },
} satisfies Record<string, ReadyAudit>;

export type ReadyAuditKey = keyof typeof READY_AUDITS;

const isReadyAudit = (key: string | null): key is ReadyAuditKey => !!key && Object.hasOwn(READY_AUDITS, key);

/** A new daily audit with its questions filled in. Only the stores and who does the audit are left to pick. */
export const readyAuditSnapshot = (key: string | null, startDate: string): BuilderSnapshot | null => {
  if (!isReadyAudit(key)) return null;
  const { name, lists } = READY_AUDITS[key];
  return {
    ...BLANK_SNAPSHOT,
    name,
    recurrence: 'DAILY',
    opensTime: '09:30',
    cutoffTime: '23:59',
    lateUntilTime: '',
    scoringMode: 'POINTS',
    startDate,
    itemDrafts: lists.map(({ label, items }) => ({ ...emptyItemDraft(), label, itemType: 'AUDIT', auditOccupations: [label], accessories: [...items] })),
  };
};
