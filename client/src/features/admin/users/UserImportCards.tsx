import { BriefcaseBusiness, KeyRound, Mail, ShieldCheck, Store, Wand2 } from 'lucide-react';
import { Button, Combobox, Input, SlidingTabs, SmoothShow, type ComboboxOption, type SlidingTabOption } from '../../../components';
import { FIELD_RING, ImportCard, ImportIssue } from '../../../components/importDialog';
import type { ImportRole } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import { DepartmentField } from '../../departments/DepartmentField';
import { ROLE_META } from '../roleBadge';
import { FormField } from './FormField';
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
const ACCESS_OPTIONS: ComboboxOption[] = ACCESS_LEVELS.map((role) => ({ value: role, label: ROLE_META[role].label, pickedLabel: `${ROLE_META[role].label} access`, hint: ROLE_META[role].description }));

const ringOf = (value: string, guessed: boolean) => (!value ? FIELD_RING.fix : guessed ? FIELD_RING.check : undefined);

export interface StoreText {
  text: string;
  value: string;
  guessed: boolean;
}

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
    <ImportCard id="import-store" title="Which store">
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
      <SmoothShow show={texts.some((t) => t.guessed)}>
        <ImportIssue tone="check">Stores with an amber outline are our guess. Please check them.</ImportIssue>
      </SmoothShow>
    </ImportCard>
  );
};

export interface PlacedGroup extends DesignationGroup {
  department: string;
  guessed: boolean;
  departments: Department[];
}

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
    <ImportCard id="import-work" title="Department and access">
      <p className="t-meta text-text-muted">The designation is what they do. Access is what they can see in the app.</p>
      <ul className="flex flex-col divide-y divide-border/60" aria-label="Department and access for each designation">
        {groups.map((g, i) => {
          const who = g.occupation || 'people without a designation';
          return (
            // Choosing a store moves the group to it, so its place in the list is what stays the same.
            <li key={`${g.occupation}:${i}`} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 t-card font-display font-semibold text-text">
                <BriefcaseBusiness size={16} className="shrink-0 text-text-muted" aria-hidden />
                <span className="min-w-0 break-words">{g.occupation || 'No designation'}</span>
                <span className="t-meta font-medium tabular-nums text-text-muted">
                  {[peopleCount(g.count), severalStores && storeNameOf(stores, g.storeId)].filter(Boolean).join(' · ')}
                </span>
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {g.needsDepartment && (
                  <DepartmentField
                    label={`Department for ${who}`}
                    value={g.department}
                    onChange={(id) => onDepartment(g.key, id)}
                    departments={g.departments}
                    noneLabel={g.occupation ? undefined : 'No department'}
                    className={g.occupation ? ringOf(g.department, g.guessed) : g.guessed ? FIELD_RING.check : undefined}
                  />
                )}
                {g.role !== null && (
                  <Combobox
                    label={`Access for ${who}`}
                    icon={ShieldCheck}
                    value={g.role}
                    onChange={(role) => onAccess(g.key, role as ImportRole)}
                    placeholder="As in your file"
                    options={ACCESS_OPTIONS}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <SmoothShow show={groups.some((g) => g.guessed)}>
        <ImportIssue tone="check">Departments with an amber outline are our guess. Please check them.</ImportIssue>
      </SmoothShow>
    </ImportCard>
  );
};

interface ImportSignInCardProps {
  signIn: SignIn;
  onSignIn: (signIn: SignIn) => void;
  password: string;
  onPassword: (password: string) => void;
}

export const ImportSignInCard = ({ signIn, onSignIn, password, onPassword }: ImportSignInCardProps) => (
  <ImportCard id="import-sign-in" title="How new people sign in the first time">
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
          <Wand2 aria-hidden />
          Make one
        </Button>
      </div>
    </SmoothShow>
    <p className="t-meta text-text-muted">
      {signIn === 'password'
        ? 'Use a capital letter and a number. They must choose their own password the first time they sign in.'
        : 'Each person gets a code by email and sets their own password with it.'}
    </p>
  </ImportCard>
);
