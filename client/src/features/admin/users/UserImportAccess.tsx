import { useState } from 'react';
import { KeyRound, Mail, RefreshCw, ShieldCheck, UserPlus, X } from 'lucide-react';
import { Button, Combobox, Input, SlidingTabs, SmoothRows, SmoothShow, type ComboboxOption, type SlidingTabOption } from '../../../components';
import { ROW_GROUP_CLASS } from '../../../components/form/rowGroupClass';
import type { ImportRole } from '../../../api/admin';
import { ROLE_META } from '../roleBadge';
import { AskRow, StepHead } from './UserImportParts';
import { generatePassword } from './passwordTools';
import { peopleCount } from './userDisplay';
import { accessExceptions, groupKeyOf, storeNameOf, type NewPerson, type SignIn } from './userImportPlan';

const SIGN_IN_TABS: SlidingTabOption<SignIn>[] = [
  { value: 'password', label: 'One password for all', shortLabel: 'One password', icon: KeyRound },
  { value: 'code', label: 'Email each a code', shortLabel: 'Email a code', icon: Mail },
];

const ACCESS_LEVELS: readonly ImportRole[] = ['USER', 'AGENT', 'MANAGER', 'SENIOR', 'APPROVAL_MANAGER'];
const ACCESS_OPTIONS: ComboboxOption[] = ACCESS_LEVELS.map((role) => ({ value: role, label: ROLE_META[role].label, hint: ROLE_META[role].description }));

interface ExceptionRow {
  key: number;
  people: readonly NewPerson[];
  /** Empty until it is chosen; until then they stay User. */
  role: ImportRole | '';
}

interface UserImportAccessProps {
  /** Everyone who will be added. */
  people: readonly NewPerson[];
  stores: readonly { id: string; name: string }[];
  onAccess: (rowIndexes: readonly number[], role: ImportRole) => void;
  signIn: SignIn;
  onSignIn: (signIn: SignIn) => void;
  password: string;
  onPassword: (password: string) => void;
  /** They tried to go on with a password that does not work; the line above the buttons says why. */
  passwordWrong: boolean;
}

/** What new people can see, where only those who are not plain users are listed, and how they sign in the first time. */
export const UserImportAccess = ({ people, stores, onAccess, signIn, onSignIn, password, onPassword, passwordWrong }: UserImportAccessProps) => {
  const [choosing, setChoosing] = useState<readonly NewPerson[] | null>(null);
  const exceptions: ExceptionRow[] = accessExceptions(people);
  const rows = choosing ? [...exceptions, { key: -1, people: choosing, role: '' as const }] : exceptions;

  const plain = people.filter((p) => p.role === 'USER');
  const placeOf = (p: NewPerson) => [p.occupation || 'No designation', storeNameOf(stores, p.storeId)].filter(Boolean).join(' · ');
  const byDesignation = [...new Map(plain.filter((p) => p.occupation).map((p) => [groupKeyOf(p), p])).entries()]
    .map(([key, first]) => ({ key, first, people: plain.filter((p) => groupKeyOf(p) === key) }))
    .sort((a, b) => a.first.occupation.localeCompare(b.first.occupation));
  const choices: ComboboxOption[] = [
    ...byDesignation.map(({ key, first, people: same }) => ({
      value: `all:${key}`, label: first.occupation, hint: [peopleCount(same.length), storeNameOf(stores, first.storeId)].filter(Boolean).join(' · '), group: 'Everyone with this designation',
    })),
    ...plain.map((p) => ({ value: `one:${p.rowIndex}`, label: p.name, hint: placeOf(p), group: 'One person' })),
  ];
  const choose = (value: string) =>
    setChoosing(value.startsWith('all:') ? byDesignation.find(({ key }) => value === `all:${key}`)?.people ?? null : plain.filter((p) => value === `one:${p.rowIndex}`));
  const setRole = (row: ExceptionRow, role: ImportRole) => {
    onAccess(row.people.map((p) => p.rowIndex), role);
    if (row.key === -1) setChoosing(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <StepHead
          title="What they can see"
          hint={rows.length ? 'Everyone new is a User and sees only their own work, except these:' : 'Everyone new is a User and sees only their own work.'}
        />
        <SmoothRows label="People with more access" items={rows} rowKey={(r) => r.key} className={`${ROW_GROUP_CLASS} pr-2 empty:hidden`}>
          {(row) => {
            const [first] = row.people;
            const one = row.people.length === 1;
            const who = one ? first!.name : first!.occupation || 'No designation';
            return (
              <AskRow title={who} detail={one ? placeOf(first!) : [peopleCount(row.people.length), storeNameOf(stores, first!.storeId)].filter(Boolean).join(' · ')}>
                <div className="flex items-center gap-1">
                  <Combobox
                    label={`Access for ${who}`}
                    icon={ShieldCheck}
                    value={row.role}
                    onChange={(role) => setRole(row, role as ImportRole)}
                    placeholder="Choose access"
                    options={ACCESS_OPTIONS}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Make ${who} a User again`}
                    title="Back to User"
                    onClick={() => (row.role ? setRole(row, 'USER') : setChoosing(null))}
                    className="size-11 shrink-0 p-0 pointer-fine:size-9"
                  >
                    <X aria-hidden />
                  </Button>
                </div>
              </AskRow>
            );
          }}
        </SmoothRows>
        {plain.length > 0 && (
          <Combobox label="Who needs more access" icon={UserPlus} value="" onChange={choose} placeholder="Give someone more access" options={choices} searchable searchPlaceholder="Search a name or designation…" />
        )}
      </section>

      <section className="flex flex-col gap-3">
        <StepHead
          title="First sign-in"
          hint={signIn === 'password' ? 'New people sign in with this once, then choose their own password.' : 'Each new person gets a code by email and sets their own password with it.'}
        />
        <SlidingTabs label="How new people sign in the first time" fill pressed options={SIGN_IN_TABS} value={signIn} onChange={onSignIn} />
        <SmoothShow show={signIn === 'password'}>
          <div data-ask="password" className="flex items-end gap-2 p-px">
            <Input
              id="import-password"
              label="Temporary password"
              value={password}
              onChange={(e) => onPassword(e.target.value)}
              aria-invalid={passwordWrong || undefined}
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
      </section>
    </div>
  );
};
