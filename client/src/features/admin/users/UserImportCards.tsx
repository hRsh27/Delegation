import type { ReactNode } from 'react';
import { KeyRound, Mail, ShieldCheck, Store, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Combobox, Input, SlidingTabs, SmoothShow, type ComboboxOption, type SlidingTabOption } from '../../../components';
import { FIELD_RING, ImportIssue } from '../../../components/importDialog';
import type { ImportRole } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import { DepartmentField } from '../../departments/DepartmentField';
import { ROLE_META } from '../roleBadge';
import { FormField } from '../../../components/form';
import { generatePassword } from './passwordTools';
import { peopleCount } from './userDisplay';
import { storeNameOf, type DesignationGroup } from './userImportPlan';

type Place = { id: string; name: string };

export type SignIn = 'password' | 'code';

/** The choice for a store in the file that is no store at all, such as "Head office". */
export const NO_STORE = 'none';

const SIGN_IN_TABS: SlidingTabOption<SignIn>[] = [
  { value: 'password', label: 'One password for all', shortLabel: 'One password', icon: KeyRound },
  { value: 'code', label: 'Email each a code', shortLabel: 'Email a code', icon: Mail },
];

const ACCESS_LEVELS: readonly ImportRole[] = ['USER', 'AGENT', 'MANAGER', 'SENIOR', 'APPROVAL_MANAGER'];
const ACCESS_OPTIONS: ComboboxOption[] = ACCESS_LEVELS.map((role) => ({ value: role, label: ROLE_META[role].label, hint: ROLE_META[role].description }));

const ringOf = (value: string, guessed: boolean) => (!value ? FIELD_RING.fix : guessed ? FIELD_RING.check : undefined);

export interface StoreText {
  text: string;
  value: string;
  guessed: boolean;
}

interface SetupPartProps {
  id: string;
  title: string;
  hint?: string;
  /** Shown in amber while something here is only our guess. */
  guess?: string | false;
  children: ReactNode;
}

/** One question of the set-up step, with a line between it and the one before. */
const SetupPart = ({ id, title, hint, guess, children }: SetupPartProps) => (
  <section aria-labelledby={id} className="flex flex-col gap-3 py-4 first:pt-1 last:pb-0">
    <div className="flex flex-col gap-0.5">
      <h3 id={id} className="t-card font-display font-bold text-text">{title}</h3>
      {hint && <p className="t-meta text-text-muted">{hint}</p>}
      <SmoothShow show={!!guess}><ImportIssue tone="check">{guess}</ImportIssue></SmoothShow>
    </div>
    {children}
  </section>
);

interface ImportStoreCardProps {
  stores: readonly Place[];
  /** Names in the file that are not a store here, and the store each one means. */
  texts: readonly StoreText[];
  onText: (text: string, storeId: string) => void;
  /** For people without a store in the file. Null when there are none. */
  blank: { value: string; required: boolean; onChange: (storeId: string) => void } | null;
}

export const ImportStoreCard = ({ stores, texts, onText, blank }: ImportStoreCardProps) => {
  const options = stores.map((s) => ({ value: s.id, label: s.name }));
  return (
    <SetupPart id="import-store" title="Which store" guess={texts.some((t) => t.guessed) && 'We guessed the ones in amber. Please check them.'}>
      <div className="grid gap-3 sm:grid-cols-2">
        {texts.map(({ text, value, guessed }) => (
          <FormField key={text} label={`“${text}” in your file`}>
            <Combobox
              label={`Store for ${text}`}
              icon={Store}
              value={value}
              onChange={(id) => onText(text, id)}
              placeholder="Choose a store"
              options={[{ value: NO_STORE, label: 'No store' }, ...options]}
              className={ringOf(value, guessed)}
            />
          </FormField>
        ))}
        {blank && (
          <FormField label={blank.required ? 'Store' : 'Store, when the file gives none'}>
            <Combobox
              label="Store"
              icon={Store}
              value={blank.value}
              onChange={blank.onChange}
              placeholder="Choose a store"
              options={options}
              emptyOptionLabel={blank.required ? undefined : 'No store'}
              className={blank.required && !blank.value ? FIELD_RING.fix : undefined}
            />
          </FormField>
        )}
      </div>
    </SetupPart>
  );
};

export interface PlacedGroup extends DesignationGroup {
  department: string;
  guessed: boolean;
  departments: Department[];
}

/** Designation, department and access side by side; on a phone the two fields sit under the designation. */
const WORK_ROW = 'grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]';

interface ImportWorkCardProps {
  groups: readonly PlacedGroup[];
  stores: readonly Place[];
  onDepartment: (key: string, departmentId: string) => void;
  onAccess: (key: string, role: ImportRole) => void;
}

/** What each designation needs once for all its people: a department, and separately what they can see. */
export const ImportWorkCard = ({ groups, stores, onDepartment, onAccess }: ImportWorkCardProps) => {
  const severalStores = new Set(groups.map((g) => g.storeId)).size > 1;
  return (
    <SetupPart
      id="import-work"
      title="Department and access"
      hint="Access is what they can see in the app."
      guess={groups.some((g) => g.guessed) && 'We guessed the ones in amber. Please check them.'}
    >
      <ul className="flex flex-col divide-y divide-border/60" aria-label="Department and access for each designation">
        {groups.map((g, i) => {
          const who = g.occupation || 'people without a designation';
          const both = g.needsDepartment && g.role !== null;
          return (
            // Choosing a store moves the group to it, so its place in the list is what stays the same.
            <li key={`${g.occupation}:${i}`} className={cn('grid items-center gap-2 py-2.5 first:pt-0 last:pb-0', WORK_ROW)}>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 max-sm:col-span-2 sm:flex-col">
                <span className="min-w-0 break-words t-card font-display font-semibold text-text">{g.occupation || 'No designation'}</span>
                <span className="t-meta tabular-nums text-text-muted">
                  {[peopleCount(g.count), severalStores && storeNameOf(stores, g.storeId)].filter(Boolean).join(' · ')}
                </span>
              </span>
              {g.needsDepartment && (
                <span className={cn('min-w-0', !both && 'max-sm:col-span-2')}>
                  <DepartmentField
                    label={`Department for ${who}`}
                    value={g.department}
                    onChange={(id) => onDepartment(g.key, id)}
                    departments={g.departments}
                    noneLabel={g.occupation ? undefined : 'No department'}
                    className={g.occupation ? ringOf(g.department, g.guessed) : g.guessed ? FIELD_RING.check : undefined}
                  />
                </span>
              )}
              {g.role !== null && (
                <span className={cn('min-w-0 sm:col-start-3', !both && 'max-sm:col-span-2')}>
                  <Combobox
                    label={`Access for ${who}`}
                    icon={ShieldCheck}
                    value={g.role}
                    onChange={(role) => onAccess(g.key, role as ImportRole)}
                    placeholder="As in your file"
                    options={ACCESS_OPTIONS}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </SetupPart>
  );
};

interface ImportSignInCardProps {
  signIn: SignIn;
  onSignIn: (signIn: SignIn) => void;
  password: string;
  onPassword: (password: string) => void;
}

export const ImportSignInCard = ({ signIn, onSignIn, password, onPassword }: ImportSignInCardProps) => (
  <SetupPart
    id="import-sign-in"
    title="First sign-in"
    hint={signIn === 'password' ? 'New people sign in with this once, then choose their own password.' : 'Each new person gets a code by email and sets their own password with it.'}
  >
    <SlidingTabs label="How new people sign in the first time" fill pressed options={SIGN_IN_TABS} value={signIn} onChange={onSignIn} />
    <SmoothShow show={signIn === 'password'}>
      <div className="flex items-end gap-2">
        <Input
          id="import-password"
          label="Temporary password"
          value={password}
          onChange={(e) => onPassword(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="8 letters or more"
          containerClassName="min-w-0 flex-1"
        />
        <Button type="button" variant="outline" onClick={() => onPassword(generatePassword())} className="h-11 shrink-0 sm:pointer-fine:h-10">
          <RefreshCw aria-hidden />
          New one
        </Button>
      </div>
    </SmoothShow>
  </SetupPart>
);
