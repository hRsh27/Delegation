import { useMemo } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Textarea, Modal, InlineError, SelectDropdown } from '../../../components';
import { roleOption } from './roleLookTone';
import { useCreateCustomRoleMutation, useUpdateCustomRoleMutation, useCustomRolesQuery } from '../hook';
import { ROLE_META, ROLE_ORDER } from '../roleBadge';
import { useDiscardGuard } from '../useDiscardGuard';
import { useFinePointer } from '../../../lib/useMediaQuery';
import { FormField, FormGroup, ToggleField } from '../../../components/form';
import type { CustomRole } from '../../../api/customRoles';
import type { Role } from '../../../api/admin';

const ROLE_OPTIONS = ROLE_ORDER.map(roleOption);

const buildCustomRoleSchema = (existing: CustomRole[] | undefined, ignoreId: string | undefined) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Role name is required')
      .max(80, 'Keep the name under 80 characters')
      .superRefine((value, ctx) => {
        const taken = (existing ?? []).some((r) => r.id !== ignoreId && r.name.toLowerCase() === value.toLowerCase());
        if (taken) ctx.addIssue({ code: 'custom', message: `A role called ${value} already exists` });
      }),
    baseRole: z.enum(ROLE_ORDER as [Role, ...Role[]]),
    description: z.string().trim().max(255),
    isActive: z.boolean(),
  });

type CustomRoleFields = z.infer<ReturnType<typeof buildCustomRoleSchema>>;

interface CustomRoleFormProps {
  onClose: () => void;
  customRole?: CustomRole;
}

export const CustomRoleForm = ({ onClose, customRole }: CustomRoleFormProps) => {
  const finePointer = useFinePointer();
  const isEditing = !!customRole;
  const createMutation = useCreateCustomRoleMutation();
  const updateMutation = useUpdateCustomRoleMutation();
  const mutation = isEditing ? updateMutation : createMutation;

  const { data: existing } = useCustomRolesQuery();
  const schema = useMemo(() => buildCustomRoleSchema(existing, customRole?.id), [existing, customRole?.id]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
  } = useForm<CustomRoleFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: customRole?.name ?? '',
      baseRole: customRole?.baseRole ?? 'USER',
      description: customRole?.description ?? '',
      isActive: customRole?.isActive ?? true,
    },
  });

  const baseRoleValue = useWatch({ control, name: 'baseRole' });
  const isPending = mutation.isPending;
  const requestClose = useDiscardGuard(isDirty, isPending, onClose);

  const onSubmit = (data: CustomRoleFields) => {
    const payload = { name: data.name, baseRole: data.baseRole, description: data.description || undefined, isActive: data.isActive };
    if (isEditing && customRole) {
      updateMutation.mutate({ id: customRole.id, payload }, { onSuccess: onClose });
    } else {
      createMutation.mutate(payload, { onSuccess: onClose });
    }
  };

  return (
    <Modal
      open
      onClose={requestClose}
      title={isEditing ? 'Edit role' : 'New role'}
      description={isEditing ? "Update this role's name and permissions." : 'Give it a name, then pick which existing role it behaves like.'}
      submit={{ label: isEditing ? 'Save' : 'Create', spokenLabel: isEditing ? 'Save changes' : 'Create role', form: 'custom-role-form', isLoading: isPending }}
      size="lg"
      draggable
    >
      <form id="custom-role-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <fieldset disabled={isPending} className="load-in flex flex-col gap-5 disabled:opacity-60">

          <FormGroup title="Role">
            <Input id="name" label="Name" placeholder="e.g. Billing Executive" autoFocus={finePointer} error={errors.name?.message} {...register('name')} />
            <Textarea id="description" label="Description" rows={3} placeholder="Optional. What they do" error={errors.description?.message} {...register('description')} />
          </FormGroup>

          <FormGroup title="What they can do">
            <FormField label="Behaves like" hint={ROLE_META[baseRoleValue].description}>
              <Controller
                control={control}
                name="baseRole"
                render={({ field }) => (
                  <SelectDropdown label="Behaves like" aria-label="Behaves like" options={ROLE_OPTIONS} value={field.value} onChange={field.onChange} />
                )}
              />
            </FormField>

            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (<ToggleField id="isActive" label="Active" description="Turn off to hide it from the role picker. People already on it keep it." checked={field.value} onChange={field.onChange} />
              )}
            />
          </FormGroup>
        </fieldset>

        {mutation.isError && (
          <InlineError message={mutation.error instanceof Error ? mutation.error.message : `Couldn't ${isEditing ? 'save' : 'create'} this role. Try again.`} />
        )}
      </form>
    </Modal>
  );
};
