import { PeoplePicker, SmoothShow } from '../../../../components';
import { useAssignableUsersQuery, useDepartmentsQuery } from '../../hook';
import { SelectedPeopleChips } from '../form/SelectedPeopleChips';
import { AuditOccupations } from './AuditOccupations';
import { AuditUniformLists } from './AuditUniformLists';
import { HiddenPeopleNotice } from './HiddenPeopleNotice';
import { SettingSwitch } from './SettingRow';
import type { AuditSetup } from './auditLists';
import { peopleWith } from './occupationPeople';
import { peopleCount, splitByVisible } from './peopleSplit';

interface AuditFieldsProps {
  id: string;
  setup: AuditSetup;
  onChange: (patch: Partial<AuditSetup>) => void;
  storeIds?: string[];
  /** Everyone in the picked stores, or null while no store is picked. */
  validPersonIds?: ReadonlySet<string> | null;
}

/** Sets up an Audit question: who is checked, what is ticked for them, and when a photo is needed. */
export const AuditFields = ({ id, setup, onChange, storeIds = [], validPersonIds = null }: AuditFieldsProps) => {
  const { data: departments = [] } = useDepartmentsQuery();
  const { data: storePeople } = useAssignableUsersQuery(undefined, undefined, storeIds, storeIds.length > 0);
  const people = storeIds.length > 0 ? storePeople : undefined;
  const byOccupation = people ? peopleWith(people, setup.auditOccupations).filter((p) => !setup.auditLeftOut.includes(p.id)).map((p) => p.id) : [];
  const { shown, hidden } = splitByVisible(setup.auditUserIds, validPersonIds);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="t-label">Who gets checked</span>
        <AuditOccupations
          names={setup.auditOccupations}
          onChange={(auditOccupations) => onChange({ auditOccupations })}
          leftOut={setup.auditLeftOut.filter((personId) => !setup.auditUserIds.includes(personId))}
          onPutBack={() => onChange({ auditLeftOut: [] })}
          storeIds={storeIds}
          departments={departments}
          people={people}
        />
        <SmoothShow show={hidden.length > 0} className="-mb-1.5">
          <HiddenPeopleNotice
            className="mb-1.5"
            message={`${peopleCount(hidden.length)} ${hidden.length === 1 ? 'is' : 'are'} not in the selected stores.`}
            onRemove={() => onChange({ auditUserIds: shown })}
          />
        </SmoothShow>
        <PeoplePicker
          title="Who gets checked"
          placeholder={setup.auditOccupations.length > 0 ? 'Add more people' : 'Pick people'}
          groupBy="occupation"
          storeIds={storeIds}
          departments={departments}
          selected={shown}
          onChange={(ids) => onChange({ auditUserIds: [...hidden, ...ids] })}
        />
        <SelectedPeopleChips ids={shown} label="People to check" onRemove={(personId) => onChange({ auditUserIds: setup.auditUserIds.filter((x) => x !== personId) })} />
      </div>
      <AuditUniformLists setup={setup} onChange={onChange} personIds={[...new Set([...byOccupation, ...shown])]} />
      <SettingSwitch
        id={`audit-photo-${id}`}
        label="Photo only when something is missing"
        hint={setup.auditPhotoOnlyOnMiss ? 'No photo for people with everything ticked, so there is less proof.' : 'Everyone needs a photo. It can be added after the check.'}
        checked={setup.auditPhotoOnlyOnMiss}
        onChange={(auditPhotoOnlyOnMiss) => onChange({ auditPhotoOnlyOnMiss })}
      />
    </div>
  );
};
