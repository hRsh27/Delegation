import { useId, useState, type FormEvent } from 'react';
import { Modal } from '../../../components';
import { FormGroup } from '../../../components/form';
import type { AdminUser } from '../../../api/admin';
import { useResetUserPasswordMutation } from '../hook';
import { PasswordActions, PasswordRow, PasswordSharedPanel } from './PasswordPanels';
import { generatePassword, passwordProblem } from './passwordTools';
import { fullName } from './userDisplay';

interface ResetPasswordDialogProps {
  user: AdminUser;
  onClose: () => void;
}

export const ResetPasswordDialog = ({ user, onClose }: ResetPasswordDialogProps) => {
  const formId = useId();
  const reset = useResetUserPasswordMutation();
  const [password, setPassword] = useState(() => generatePassword());
  const [tried, setTried] = useState(false);
  const problem = passwordProblem(password);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!problem && !reset.isPending) reset.mutate({ id: user.id, password });
  };

  if (reset.isSuccess) {
    return (
      <Modal open onClose={onClose} size="lg" title="Password reset" description={`${fullName(user)} can sign in with it now.`} dismissOnOutsideClick={false}>
        <PasswordSharedPanel password={password} email={user.email} onDone={onClose} />
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Reset password"
      description={`Gives ${fullName(user)} a temporary password.`}
      submit={{ label: 'Reset', spokenLabel: 'Reset password', form: formId, isLoading: reset.isPending }}
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <FormGroup title={fullName(user)} note="Their old password stops working. They sign in with this one once, then choose their own.">
          <PasswordRow id="reset-password" value={password} onChange={setPassword} error={tried ? problem ?? undefined : undefined} />
          <PasswordActions password={password} onMake={setPassword} />
        </FormGroup>
      </form>
    </Modal>
  );
};
