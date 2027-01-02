import { Fragment, useState } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { Button, Combobox, SmoothRows, SmoothShow } from '../../../components';
import { RowGroup } from '../../../components/form';
import { ROW_GROUP_CLASS } from '../../../components/form/rowGroupClass';
import { FIELD_RING, ImportCheck } from '../../../components/importDialog';
import type { Department } from '../../../api/departments';
import { DepartmentField, DepartmentTile } from '../../departments/DepartmentField';
import { departmentLabelBeside, departmentPath } from '../../departments/departmentOptions';
import { AskRow, ImportFold, StepHead } from './UserImportParts';
import { peopleCount } from './userDisplay';
import { byStore, placeStatus, sharedDepartments, type DesignationGroup, type MatchedGroup, type PlaceStatus } from './userImportPlan';

export interface PlacedGroup extends DesignationGroup {
  department: string;
  /** The department is our choice, not theirs. */
  guessed: boolean;
  departments: Department[];
}

interface UserImportDepartmentsProps {
  groups: readonly PlacedGroup[];
  /** Those with a department already, shown so it can be checked. */
  matched: readonly MatchedGroup[];
  departments: readonly Department[];
  stores: readonly { id: string; name: string }[];
  onDepartment: (choices: readonly { key: string; departmentId: string }[]) => void;
  /** Opens the new department form with this name in it, for these designations. */
  onCreate: (groups: readonly PlacedGroup[], name: string, onCreated: () => void) => void;
  /** The one the button at the bottom has just gone to. */
  asked: string | null;
}

/** A department for each designation: those without one first, the rest folded away. Several can be ticked and set together. */
export const UserImportDepartments = ({ groups, matched, departments, stores, onDepartment, onCreate, asked }: UserImportDepartmentsProps) => {
  const [tickedKeys, setTickedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const inStatus = (status: PlaceStatus) => groups.filter((g) => placeStatus(g) === status);
  const pending = inStatus('pending');
  const guessed = inStatus('guessed');
  const ready = inStatus('ready');
  const [startedDone] = useState(pending.length === 0);

  const ticked = groups.filter((g) => tickedKeys.has(g.key));
  const shared = sharedDepartments(departments, [...new Set(ticked.map((g) => g.storeId))]);
  const tick = (keys: readonly string[], on: boolean) =>
    setTickedKeys((prev) => new Set(on ? [...prev, ...keys] : [...prev].filter((key) => !keys.includes(key))));
  const setForAll = (value: string) => {
    const choice = shared.find((d) => d.value === value);
    if (!choice) return;
    onDepartment(ticked.map((g) => ({ key: g.key, departmentId: choice.idOf.get(g.storeId)! })));
    setTickedKeys(new Set());
  };

  const row = (g: PlacedGroup) => (
    <AskRow
      ask={g.key}
      title={g.occupation || 'No designation'}
      detail={peopleCount(g.count)}
      tick={<ImportCheck checked={tickedKeys.has(g.key)} onChange={(on) => tick([g.key], on)} />}
    >
      <DepartmentField
        label={`Department for ${g.occupation || 'people without a designation'}`}
        value={g.department}
        onChange={(departmentId) => {
          onDepartment([{ key: g.key, departmentId }]);
          tick([g.key], false);
        }}
        departments={g.departments}
        noneLabel={g.occupation ? undefined : 'No department'}
        onCreateNew={(name) => onCreate([g], name, () => tick([g.key], false))}
        hideStore
        className={asked === g.key && !g.department ? FIELD_RING.fix : undefined}
      />
    </AskRow>
  );

  const matchedRow = (g: MatchedGroup) => {
    const department = departments.find((d) => d.id === g.departmentId);
    return (
      <AskRow title={g.occupation || 'No designation'} detail={peopleCount(g.count)}>
        <span className="flex min-h-10 min-w-0 items-center gap-2">
          <DepartmentTile name={department ? departmentPath(department) : null} size="sm" />
          <span className="min-w-0 break-words t-card font-medium text-text">{department ? departmentLabelBeside(department, g.storeId) : 'No longer in the app'}</span>
        </span>
      </AskRow>
    );
  };

  const stored = (shown: readonly PlacedGroup[], toDo = false) => (
    <SmoothRows items={byStore(shown, stores)} rowKey={(s) => s.storeId} className="flex flex-col">
      {({ name, groups: inStore }) => {
        const keys = inStore.map((g) => g.key);
        const allTicked = keys.every((key) => tickedKeys.has(key));
        return (
          <section aria-label={name} className="flex flex-col gap-1.5 pb-4">
            <div className="flex min-h-9 items-center justify-between gap-2">
              <h4 className="flex items-baseline gap-1.5 t-card font-display font-bold text-text">
                {name}
                {toDo && <span className="t-meta font-medium tabular-nums text-text-muted">{inStore.length} left</span>}
              </h4>
              {toDo && inStore.length > 1 && (
                <Button type="button" variant="ghost" size="sm" aria-label={`${allTicked ? 'Untick' : 'Tick'} all in ${name}`} onClick={() => tick(keys, !allTicked)} className="pointer-coarse:h-11">
                  {allTicked ? 'Untick all' : 'Tick all'}
                </Button>
              )}
            </div>
            <SmoothRows label={name} items={inStore} rowKey={(g) => g.key} className={`${ROW_GROUP_CLASS} pr-4`}>{row}</SmoothRows>
          </section>
        );
      }}
    </SmoothRows>
  );

  return (
    <div className="flex flex-col gap-4">
      <StepHead title="Choose departments" hint={groups.length > 0 && 'One for each designation. Tick several to set them together.'} />

      <div className="sticky top-0 z-10 -mx-1 -my-2 bg-background px-1 empty:hidden">
        <SmoothShow show={ticked.length > 0}>
          <div role="group" aria-label="Set one department for the ticked ones" className="flex flex-wrap items-center gap-2 py-2">
            <span className="t-card font-display font-bold tabular-nums text-text" aria-live="polite">{ticked.length} ticked</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => setTickedKeys(new Set())} className="pointer-coarse:h-11 max-sm:ml-auto">Clear</Button>
            <div className="min-w-0 max-sm:w-full sm:ml-auto sm:w-72">
              <Combobox
                label={`Department for these ${ticked.length}`}
                icon={Building2}
                value=""
                onChange={setForAll}
                placeholder="Set their department"
                options={shared.map(({ value, label }) => ({ value, label }))}
                onCreateNew={(name) => onCreate(ticked, name, () => setTickedKeys(new Set()))}
                createNewLabel="Create department"
                searchable
                searchPlaceholder="Search departments…"
              />
            </div>
          </div>
        </SmoothShow>
      </div>

      {pending.length > 0 ? <div>{stored(pending, true)}</div> : (
        <p className="flex items-center gap-2 t-card font-semibold text-success">
          <CheckCircle2 className="size-5 shrink-0" aria-hidden />
          Every designation has a department.
        </p>
      )}

      <div className="flex flex-col divide-y divide-border/60 empty:hidden">
        {guessed.length > 0 && (
          <ImportFold title="Guessed by us" count={guessed.length} hint="Chosen from the name. Please check them." startOpen={startedDone}>{stored(guessed)}</ImportFold>
        )}
        {ready.length > 0 && <ImportFold title="Ready" count={ready.length}>{stored(ready)}</ImportFold>}
        {matched.length > 0 && (
          <ImportFold title="Already matched" count={matched.length} hint="Their department is in your file or in the app." startOpen={groups.length === 0}>
            {byStore(matched, stores).map(({ storeId, name, groups: inStore }) => (
              <section key={storeId} aria-label={name} className="flex flex-col gap-1.5 pb-4">
                <h4 className="flex min-h-9 items-center t-card font-display font-bold text-text">{name}</h4>
                <RowGroup className="pr-4">{inStore.map((g) => <Fragment key={g.key}>{matchedRow(g)}</Fragment>)}</RowGroup>
              </section>
            ))}
          </ImportFold>
        )}
      </div>
    </div>
  );
};
