import { ToggleChip } from '../../components';
import type { CorrectionPerson } from './correctionItems';

interface CorrectionPeopleProps {
  label: string;
  people: readonly CorrectionPerson[];
  chosen: readonly CorrectionPerson[];
  disabled: boolean;
  onChange: (ids: string[]) => void;
}

/** Who a team check goes back for. Everyone left out keeps their check. */
export const CorrectionPeople = ({ label, people, chosen, disabled, onChange }: CorrectionPeopleProps) => {
  const chosenIds = new Set(chosen.map((p) => p.id));
  const toggle = (id: string) => onChange(people.filter((p) => (p.id === id) !== chosenIds.has(p.id)).map((p) => p.id));
  const ordered = [...people.filter((p) => p.missing.length > 0), ...people.filter((p) => p.missing.length === 0)];
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={`Who to check again for: ${label}`}>
      <p className="t-meta font-display text-text-secondary">
        <span className="font-semibold text-text">Who needs to be checked again?</span> Everyone else stays done.
      </p>
      <div className="flex flex-wrap gap-2">
        {ordered.map((person) => (
          <ToggleChip key={person.id} on={chosenIds.has(person.id)} disabled={disabled} onClick={() => toggle(person.id)} className="max-w-full">
            <span className="truncate">{person.name}</span>
            {person.missing.length > 0 && <span className="shrink-0 opacity-80 tabular-nums">{person.missing.length} missing</span>}
          </ToggleChip>
        ))}
      </div>
    </div>
  );
};
