import { createContext } from 'react';
import type { ChecklistInstanceItem, ChecklistInstanceItemSubmission } from '../../../../api/checklistInstances';
import { owesPhoto } from '../../teamCheckPhotos';

/** One list a uniform audit asks for first, such as the boys' or the girls'. */
export interface CheckGroup {
  key: string;
  label: string;
  itemId: string;
  personIds: ReadonlySet<string>;
  done: number;
  photosOwed: number;
  /** Everyone is checked and no photo is owed. */
  complete: boolean;
}

/** The people the opened list covers. Null shows everyone. */
export const CheckGroupContext = createContext<ReadonlySet<string> | null>(null);

const NONE: CheckGroup[] = [];

const groupOf = (item: ChecklistInstanceItem, people: ChecklistInstanceItemSubmission[], key: string, label: string): CheckGroup => {
  const done = people.filter((p) => p.isDone).length;
  const photosOwed = people.filter((p) => owesPhoto(item, p)).length;
  return {
    key, label, itemId: item.id, done, photosOwed,
    personIds: new Set(people.map((p) => p.id)),
    complete: item.isNotApplicable || (done === people.length && photosOwed === 0),
  };
};

const listsOf = (people: ChecklistInstanceItemSubmission[]) =>
  new Set(people.map((p) => p.accessories.map((a) => a.name).sort().join('\n')));

/** A single team check splits into boys and girls when the two are checked for different things. */
const splitByGender = (item: ChecklistInstanceItem): CheckGroup[] => {
  const of = (gender: 'MALE' | 'FEMALE' | null) => item.submissions.filter((p) => (p.userId?.gender ?? null) === gender);
  const [boys, girls, others] = [of('MALE'), of('FEMALE'), of(null)];
  if (!boys.length || !girls.length) return NONE;
  const boysLists = listsOf(boys);
  if ([...listsOf(girls)].every((list) => boysLists.has(list))) return NONE;
  return [
    groupOf(item, boys, 'boys', 'Boys'),
    groupOf(item, girls, 'girls', 'Girls'),
    ...(others.length ? [groupOf(item, others, 'others', 'Others')] : []),
  ];
};

/** The lists to choose from before checking anyone. Empty when there is only one, or when the audit asks other questions too. */
export const checkGroupsOf = (items: readonly ChecklistInstanceItem[]): CheckGroup[] => {
  if (!items.length || items.some((item) => item.itemType !== 'AUDIT')) return NONE;
  const [first] = items;
  return items.length > 1 ? items.map((item) => groupOf(item, item.submissions, item.id, item.label)) : splitByGender(first);
};
