import { useState, type Ref } from 'react';
import { Copy, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Button, Input, ResultHero } from '../../../components';
import { FormActions } from '../../../components/form';
import { MIN_PASSWORD_LENGTH, copyText, generatePassword } from './passwordTools';

interface PasswordRowProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

/** The temporary password as a row of a `FormGroup`. It starts in sight, since it is there to be read out and shared. */
export const PasswordRow = ({ id, value, onChange, onBlur, error, ref }: PasswordRowProps) => {
  const [shown, setShown] = useState(true);
  return (
    <Input
      ref={ref}
      id={id}
      label="Password"
      type={shown ? 'text' : 'password'}
      placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
      autoComplete="new-password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      error={error}
      suffix={(
        <button
          type="button"
          onClick={() => setShown((on) => !on)}
          className="-mr-4 flex size-9 cursor-pointer items-center justify-center rounded-md text-text-light outline-none transition-colors duration-150 ease-out hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/50 pointer-coarse:size-11"
          aria-label={shown ? 'Hide password' : 'Show password'}
        >
          {shown ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
        </button>
      )}
    />
  );
};

/** Under a `PasswordRow`. */
export const PasswordActions = ({ password, onMake }: { password: string; onMake: (password: string) => void }) => (
  <FormActions
    actions={[
      { label: 'Make another', icon: RefreshCw, onClick: () => onMake(generatePassword()) },
      { label: 'Copy', icon: Copy, onClick: () => void copyText(password), disabled: !password },
    ]}
  />
);

export const PasswordToCopy = ({ password }: { password: string }) => (
  <div className="flex items-center gap-2 rounded-2xl bg-surface py-2 pl-4 pr-2">
    <code className="min-w-0 flex-1 break-all font-mono text-base font-semibold text-text select-all">{password}</code>
    <Button type="button" variant="outline" size="sm" onClick={() => copyText(password)}>
      <Copy aria-hidden />
      Copy
    </Button>
  </div>
);

interface PasswordSharedPanelProps {
  password: string;
  email?: string;
  codeSent?: boolean;
  onDone: () => void;
}

export const PasswordSharedPanel = ({ password, email, codeSent = false, onDone }: PasswordSharedPanelProps) => (
  <div className="flex flex-col gap-4 duration-200 ease-out animate-in fade-in slide-in-from-bottom-2">
    <ResultHero title="Temporary password ready" detail={email} className="pt-4 pb-0" />
    <PasswordToCopy password={password} />
    <div className="flex flex-col gap-2 text-sm leading-relaxed text-text-secondary">
      {codeSent && (
        <p>
          We also emailed {email ?? 'them'} a 6-digit code. They can use it on the sign-in page under "Have a code? Set password" instead of this password.
        </p>
      )}
      <p>Share it now: you will not see it again after you close this. They choose their own password the first time they sign in.</p>
    </div>
    <Button type="button" variant="primary" onClick={onDone} className="w-full">Done</Button>
  </div>
);
