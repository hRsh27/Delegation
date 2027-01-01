import { Switch } from '../../../components';
import { FilterButton } from '../../workPage/FilterButton';
import { FormChoices, FormPick, FormRows } from '../../workPage/form/FormFields';
import type { QueueLookups } from '../useChecklistQueue';
import type { QueueParams, QueueParamsPatch } from '../useQueueParams';
import type { SortKey } from '../verificationModel';
import type { QueueWork } from './queueWork';

const SORTS: readonly { value: SortKey; label: string }[] = [
  { value: 'oldest', label: 'Oldest' },
  { value: 'newest', label: 'Newest' },
  { value: 'score', label: 'Lowest score' },
];

/** With more teams than this, they are picked from a list that can be searched. */
const TEAM_BUTTONS = 5;

interface WorkFilterProps {
  params: QueueParams;
  patch: (change: QueueParamsPatch) => void;
  /** Everything that could be listed, which decides the teams, stores and people to offer. */
  work: readonly QueueWork[];
  lookups: QueueLookups;
  shown: number;
}

// eslint-disable-next-line react-refresh/only-export-components
export const NO_FILTERS: QueueParamsPatch = { sort: 'oldest', team: null, store: null, person: null, problems: false };

// eslint-disable-next-line react-refresh/only-export-components
export const filterCount = ({ sort, team, store, person, problems }: QueueParams): number =>
  [sort !== 'oldest', team, store, person, problems].filter(Boolean).length;

const optionsIn = (list: readonly { id: string; name: string }[], ids: ReadonlySet<string>) =>
  list.filter(({ id }) => ids.has(id)).map(({ id, name }) => ({ value: id, label: name }));

export const WorkFilter = ({ params, patch, work, lookups, shown }: WorkFilterProps) => {
  const teams = optionsIn(lookups.departments, new Set(work.flatMap((w) => w.teamIds)));
  const stores = optionsIn(lookups.stores, new Set(work.flatMap((w) => w.storeId ?? [])));
  const people = optionsIn(lookups.people, new Set(work.flatMap((w) => w.personIds)));
  const asButtons = teams.length > 1 && teams.length <= TEAM_BUTTONS;
  return (
    <FilterButton count={filterCount(params)} doneLabel={`Show ${shown}`} onReset={() => patch(NO_FILTERS)}>
      <FormChoices label="Show first" options={SORTS} value={params.sort} onPick={(sort) => patch({ sort })} />
      {asButtons && (
        <FormChoices label="Team" className="grid-cols-2" options={[{ value: '', label: 'All teams' }, ...teams]} value={params.team ?? ''} onPick={(team) => patch({ team: team || null })} />
      )}
      <FormRows>
        {teams.length > TEAM_BUTTONS && <FormPick label="Team" title="Which team?" anyLabel="All" options={teams} value={params.team ?? ''} onChange={(team) => patch({ team: team || null })} searchPlaceholder="Search teams" />}
        {stores.length > 1 && <FormPick label="Store" title="Which store?" anyLabel="All" options={stores} value={params.store ?? ''} onChange={(store) => patch({ store: store || null })} searchPlaceholder="Search stores" />}
        <FormPick label="Person" title="Whose work?" anyLabel="All" options={people} value={params.person ?? ''} onChange={(person) => patch({ person: person || null })} searchPlaceholder="Search people" />
      </FormRows>
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm text-text">
        Only with problems
        <Switch checked={params.problems} onChange={(problems) => patch({ problems })} aria-label="Only with problems" />
      </label>
    </FilterButton>
  );
};
