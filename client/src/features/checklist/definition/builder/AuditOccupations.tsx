import { useMemo } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Combobox } from '../../../../components';
import { userLabel } from '../../../../components/userMultiSelect/people';
import type { AssignableUser } from '../../../../api/users';
import type { Department } from '../../../../api/departments';
import { occupationSuggestions } from '../../../departments/occupations';
import { useStoresQuery } from '../../hook';
import { hasOccupation, peopleWith } from './occupationPeople';
import { peopleCount } from './peopleSplit';

interface AuditOccupationsProps {
  names: string[];
  onChange: (names: string[]) => void;
  /** People who have one of the occupations but are not checked here. */
  leftOut: readonly string[];
  onPutBack: () => void;
  storeIds: string[];
  departments: readonly Department[];
  /** Everyone in the picked stores, or undefined until they are known. */
  people: readonly AssignableUser[] | undefined;
}

/** Follows whole occupations: everyone who has one is checked in their own store, new people included. */
export const AuditOccupations = ({ names, onChange, leftOut, onPutBack, storeIds, departments, people }: AuditOccupationsProps) => {
  const { data: stores = [] } = useStoresQuery();
  const options = useMemo(() => {
    const choices = occupationSuggestions(departments).filter((name) => !hasOccupation(names, name))
      .map((name) => ({ name, count: people ? peopleWith(people, [name]).length : 0 }));
    // The ones somebody here has come first.
    return [...choices.filter((c) => c.count > 0), ...choices.filter((c) => c.count === 0)]
      .map(({ name, count }) => ({ value: name, label: name, hint: count > 0 ? peopleCount(count) : undefined }));
  }, [departments, names, people]);
  const following = people ? peopleWith(people, names) : [];
  const checked = following.filter((p) => !leftOut.includes(p.id));
  const skipped = following.filter((p) => leftOut.includes(p.id));
  const byStore = storeIds.map((id) => ({
    id,
    name: stores.find((s) => s.id === id)?.name ?? 'Store',
    people: checked.filter((p) => p.storeId === id).map(userLabel),
  }));

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Occupations to check" className="flex flex-wrap items-center gap-1.5">
        {names.map((name) => (
          <span key={name} className="view-enter inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg bg-primary-700 pl-3 text-sm font-medium text-white dark:bg-primary-600 sm:pointer-fine:min-h-8">
            <span className="min-w-0 truncate">{name}</span>
            {people && <span className="font-bold tabular-nums opacity-75">{peopleWith(checked, [name]).length}</span>}
            <button
              type="button"
              onClick={() => onChange(names.filter((n) => n !== name))}
              aria-label={`Stop checking ${name}`}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none transition-colors duration-150 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 pointer-coarse:size-11"
            >
              <X size={14} aria-hidden />
            </button>
          </span>
        ))}
        <div className="w-40">
          <Combobox
            value=""
            onChange={(name) => name && onChange([...names, name])}
            icon={Plus}
            className="sm:pointer-fine:h-8 sm:pointer-fine:min-h-8"
            label="Occupation"
            placeholder="Occupation"
            options={options}
          />
        </div>
      </div>
      {names.length > 0 && people && (
        following.length === 0
          ? <p className="t-meta text-warning">Nobody in these stores has this occupation yet. Set it in People &amp; Teams and they join by themselves, or add people below.</p>
          : (
            <ul className="flex flex-col gap-0.5 t-meta text-text-muted">
              {byStore.map((store) => (
                <li key={store.id}>
                  <span className="font-semibold text-text-secondary">{store.name}</span>{' '}
                  {store.people.length > 0 ? store.people.join(', ') : 'nobody yet'}
                </li>
              ))}
            </ul>
          )
      )}
      {skipped.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 t-meta text-text-muted">
            <span className="font-semibold text-text-secondary">Left out</span> {skipped.map(userLabel).join(', ')}
          </p>
          <Button variant="ghost" size="sm" onClick={onPutBack} className="shrink-0 pointer-coarse:h-11">Put back</Button>
        </div>
      )}
    </div>
  );
};
