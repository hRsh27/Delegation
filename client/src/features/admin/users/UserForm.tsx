import { DepartmentField } from '../../departments/DepartmentField';
import { byShortName, departmentPath } from '../../departments/departmentOptions';
import { occupationAfterMove, occupationOptions } from '../../departments/occupations';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound } from 'lucide-react';
import { Input, Modal, Combobox, AvatarUpload, SelectDropdown, WeekdayPicker, InlineError, useConfirm, formatWeekdays, type SelectDropdownOption } from '../../../components';
import { useOccupationOf } from '../department/useOccupationNames';
import {
useAddOccupationMutation,
useCreateUserMutation,
useUpdateUserMutation,
useDepartmentsQuery,
useUsersQuery,
useUploadUserAvatarMutation,
useRemoveUserAvatarMutation,
} from '../hook';
import { useStoresQuery } from '../../tickets/hook';
import { resolveAvatarUrl } from '../../../lib/uploadsBase';
import { ApiError } from '../../../api/http';
import { DepartmentForm } from '../department/DepartmentForm';
import { StoreForm } from '../store/StoreForm';
import { DressTypeFormDialog } from '../dressTypes/DressTypeFormDialog';
import { useDressTypesQuery } from '../dressTypes/hook';
import type { AdminUser, Role, UpdateUserPayload } from '../../../api/admin';
import { ROLE_META, ROLE_ORDER, isDepartmentHead } from '../roleBadge';
import { useCustomRolesQuery } from '../hook';
import type { Department } from '../../../api/departments';
import type { CustomRole } from '../../../api/customRoles';
import { useAuth } from '../../../context/AuthContext';
import { FormActions, FormField, FormGroup, ToggleField } from '../../../components/form';
import { RoleTile } from '../customRoles/RoleTile';
import { roleOption } from '../customRoles/roleLookTone';
import { PasswordActions, PasswordRow, PasswordSharedPanel } from './PasswordPanels';
import { ResetPasswordDialog } from './ResetPasswordDialog';
import { generatePassword, passwordProblem } from './passwordTools';
import { fullName } from './userDisplay';

const buildUserSchema = (isEditing: boolean) =>
  z
    .object({
      firstName: z.string().trim().min(1, 'First name is required'),
      lastName: z.string().trim().optional(),
      email: z.string().trim().toLowerCase().email('Enter a valid email address'),
      phone: z
        .string()
        .trim()
        .refine((v) => !v || /^\d{10,15}$/.test(v.replace(/[\s\-().[\]{}]/g, '').replace(/^\+/, '')), 'Enter a valid phone number (10 to 15 digits)')
        .optional(),
      password: z.string().optional(),
      employeeId: z.string().trim().refine((v) => !v || /^[A-Za-z0-9][A-Za-z0-9-]{0,31}$/.test(v), 'Use letters, numbers and dashes only, up to 32 characters').optional(),
      role: z.enum(['ADMIN', 'APPROVAL_MANAGER', 'SENIOR', 'MANAGER', 'AGENT', 'USER', 'PC', 'OWNER'] as const),
      customRoleId: z.string(),
      departmentId: z.string().optional(),
      occupationId: z.string(),
      storeId: z.string().optional(),
      gender: z.enum(['', 'FEMALE', 'MALE']),
      dressTypeId: z.string(),
      reportsToId: z.string(),
      weekOffDays: z.array(z.number()).max(6, 'Leave at least one working day'),
      canCompleteAll: z.boolean(),
      checklistQuestionView: z.boolean(),
    })
    .superRefine((data, ctx) => {
      if (isEditing) return;
      const message = passwordProblem(data.password ?? '');
      if (message) ctx.addIssue({ code: 'custom', path: ['password'], message });
    });

type UserFields = z.infer<ReturnType<typeof buildUserSchema>>;

interface UserFormProps {
  onClose: () => void;
  user?: AdminUser;
  onCreated?: (user: AdminUser) => void;
  prefill?: { firstName?: string; lastName?: string; departmentId?: string };
}

const isDuplicateEmail = (err: unknown) =>
  err instanceof ApiError ? err.status === 409 : err instanceof Error && /already/i.test(err.message);

const CUSTOM_PREFIX = 'custom:';

/** Built-in roles and the custom ones in one list; a custom role's value carries its id. */
const RolePicker = ({
  role,
  customRoleId,
  customRoles,
  roleChoices,
  onRoleChange,
  onPickCustomRole,
}: {
  role: Role;
  customRoleId: string;
  customRoles: CustomRole[];
  roleChoices: Role[];
  onRoleChange: (role: Role) => void;
  onPickCustomRole: (customRole: CustomRole) => void;
}) => {
  const custom = customRoles.filter((r) => r.isActive || r.id === customRoleId);
  const options = [
    ...roleChoices.map(roleOption),
    ...custom.map((r) => ({ value: `${CUSTOM_PREFIX}${r.id}`, label: r.name, hint: `Acts as ${ROLE_META[r.baseRole].label}`, lead: <RoleTile role={r.baseRole} /> })),
  ];
  const pick = (value: string) => {
    const picked = custom.find((r) => `${CUSTOM_PREFIX}${r.id}` === value);
    if (picked) onPickCustomRole(picked);
    else onRoleChange(value as Role);
  };
  return <SelectDropdown<string> label="Role" aria-label="Role" options={options} value={customRoleId ? `${CUSTOM_PREFIX}${customRoleId}` : role} onChange={pick} />;
};

const GENDER_CHOICES: SelectDropdownOption<UserFields['gender']>[] = [
  { value: '', label: 'Not set' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'MALE', label: 'Male' },
];

export const UserForm = ({ onClose, user, onCreated, prefill }: UserFormProps) => {
  const isEditing = Boolean(user);
  const confirm = useConfirm();
  const { user: me } = useAuth();
  const isPcEditing = isEditing && me?.role === 'PC';
  const canSetQuestionView = isEditing && (me?.role === 'ADMIN' || me?.role === 'PC');
  const roleChoices = ROLE_ORDER.filter((r) => !(me?.role === 'PC' && (r === 'ADMIN' || r === 'OWNER')));
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ user: AdminUser; password: string; codeSent: boolean } | null>(null);
  const [emailCode, setEmailCode] = useState(true);

  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateUserMutation();
  const mutation = isEditing ? updateMutation : createMutation;
  const uploadAvatarMutation = useUploadUserAvatarMutation();
  const removeAvatarMutation = useRemoveUserAvatarMutation();

  const { data: departments, isPending: isDepartmentsLoading } = useDepartmentsQuery();
  const { data: stores, isPending: isStoresLoading } = useStoresQuery();
  const { data: customRoles } = useCustomRolesQuery();

  const schema = useMemo(() => buildUserSchema(isEditing), [isEditing]);

  const [creatingDepartment, setCreatingDepartment] = useState<{ name: string; parent?: Department } | null>(null);
  const addOccupation = useAddOccupationMutation();
  const [creatingStore, setCreatingStore] = useState<string | null>(null);
  const [editingDepartmentId, setEditingDepartmentId] = useState<string | null>(null);
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    setError,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UserFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: user?.firstName ?? prefill?.firstName ?? '',
      lastName: user?.lastName ?? prefill?.lastName ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      employeeId: user?.employeeId ?? '',
      role: user?.role ?? 'USER',
      customRoleId: user?.customRoleId ?? '',
      departmentId: user?.departmentId ?? prefill?.departmentId ?? '',
      occupationId: user?.occupationId ?? '',
      storeId: user?.storeId ?? '',
      gender: user?.gender ?? '',
      dressTypeId: user?.dressTypeId ?? '',
      reportsToId: user?.reportsToId ?? '',
      weekOffDays: user?.weekOffDays ? [...user.weekOffDays] : [],
      canCompleteAll: user?.canCompleteAll ?? false,
      checklistQuestionView: user?.checklistQuestionView ?? false,
      password: isEditing ? '' : generatePassword(),
    },
  });

  const [role, customRoleId, departmentId, storeId, passwordValue, genderValue, dressTypeValue] = useWatch({
    control,
    name: ['role', 'customRoleId', 'departmentId', 'storeId', 'password', 'gender', 'dressTypeId'],
  });
  const pickedCustomRole = customRoleId ? customRoles?.find((r) => r.id === customRoleId) : undefined;
  const isPending = mutation.isPending || isSubmitting;

  const inheritedOff = useMemo(() => {
    const fromStore = stores?.find((s) => s.id === storeId);
    if (fromStore?.weekOffDays?.length) return { days: fromStore.weekOffDays, from: fromStore.name };
    const fromDepartment = departments?.find((d) => d.id === departmentId);
    if (fromDepartment?.weekOffDays?.length) return { days: fromDepartment.weekOffDays, from: fromDepartment.name };
    return null;
  }, [stores, departments, storeId, departmentId]);

  const { data: dressTypes, isLoading: isDressTypesLoading } = useDressTypesQuery();
  const dressTypeOptions = useMemo(
    () =>
      (dressTypes ?? [])
        .filter((t) => t.id === dressTypeValue || (t.isActive && (!genderValue || !t.gender || t.gender === genderValue)))
        .map((t) => ({ value: t.id, label: t.gender ? `${t.name} (${t.gender === 'FEMALE' ? 'Women' : 'Men'})` : t.name })),
    [dressTypes, genderValue, dressTypeValue],
  );
  const [creatingDressType, setCreatingDressType] = useState<string | null>(null);

  const { data: allUsers, isLoading: isUsersLoading } = useUsersQuery();
  const occupationOf = useOccupationOf();
  const reportsToOptions = useMemo(
    () =>
      (allUsers ?? [])
        .filter((u) => u.id !== user?.id && u.reportsToId !== user?.id && (u.id === user?.reportsToId || (u.isActive && (isDepartmentHead(u.role) || u.role === 'PC' || u.role === 'ADMIN'))))
        .map((u) => ({ value: u.id, label: `${fullName(u)} (${ROLE_META[u.role].label})`, hint: occupationOf(u) })),
    [allUsers, user?.id, user?.reportsToId, occupationOf],
  );

  /** The head of the department, or without one, the head of the department around it or the one it reports to. */
  const headOf = (id: string | undefined): AdminUser | null => {
    if (!id) return null;
    const head = allUsers?.find((u) => u.isActive && u.id !== user?.id && isDepartmentHead(u.role) && u.departmentId === id);
    const department = departments?.find((d) => d.id === id);
    return head ?? headOf(department?.parentId ?? department?.reportsToId ?? undefined);
  };
  const departmentHead = headOf(departmentId);
  const headDepartmentName = departments?.find((d) => d.id === departmentHead?.departmentId)?.name;
  const reportsToId = useWatch({ control, name: 'reportsToId' });
  const reportsToPerson = (allUsers ?? []).find((u) => u.id === reportsToId) ?? null;
  const autoPicked = !!reportsToPerson && !!departmentHead && reportsToPerson.id === departmentHead.id;

  const requestClose = async () => {
    if (isPending) return;
    if (isDirty && !created) {
      const discard = await confirm({
        title: 'Discard changes?',
        description: 'You have changes that are not saved. If you close now, they will be lost.',
        confirmLabel: 'Discard',
        cancelLabel: 'Keep editing',
        variant: 'danger',
      });
      if (!discard) return;
    }
    onClose();
  };

  const requestCloseCreated = async () => {
    const leave = await confirm({
      title: 'Close without sharing the password?',
      description: 'This is the only time the temporary password is shown. If you have not copied it, you will need to reset it.',
      confirmLabel: 'Close',
      cancelLabel: 'Go back',
      variant: 'danger',
    });
    if (leave) onClose();
  };

  const autoFilledHead = useRef<string | null>(null);

  const fillHeadFor = (id: string) => {
    const head = headOf(id);
    const current = getValues('reportsToId');
    if (current && current !== autoFilledHead.current) return;
    setValue('reportsToId', head?.id ?? '', { shouldDirty: true });
    autoFilledHead.current = head?.id ?? null;
  };

  const seededHead = useRef(false);
  useEffect(() => {
    if (seededHead.current || isEditing || !allUsers || !departmentId || getValues('reportsToId')) return;
    seededHead.current = true;
    fillHeadFor(departmentId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allUsers, departmentId, isEditing]);

  const keepOccupationIn = (id: string) => setValue('occupationId', occupationAfterMove(departments ?? [], getValues('occupationId'), id), { shouldDirty: true });

  const handleDepartmentChange = (id: string, apply: (value: string) => void, departmentStore = departments?.find((d) => d.id === id)?.storeId) => {
    apply(id);
    fillHeadFor(id);
    keepOccupationIn(id);
    if (departmentStore) setValue('storeId', departmentStore, { shouldDirty: true });
  };

  /** Moving someone from Rohru to Solan takes them to the same department and sub-department in Solan, or as far as Solan has them. */
  const handleStoreChange = (id: string, apply: (value: string) => void) => {
    apply(id);
    const current = departments?.find((d) => d.id === getValues('departmentId'));
    if (!id || !current?.storeId || current.storeId === id) return;
    const main = departments?.find((d) => d.id === current.parentId);
    const sameThere = (wanted: Department | undefined) =>
      wanted && departments?.find((d) => d.isActive && d.storeId === id && departmentPath(d).toLowerCase() === departmentPath(wanted).toLowerCase());
    const next = sameThere(current) ?? sameThere(main);
    setValue('departmentId', next?.id ?? '', { shouldDirty: true, shouldValidate: true });
    fillHeadFor(next?.id ?? '');
    keepOccupationIn(next?.id ?? '');
  };

  /** A typed name is added straight away; without one, the department opens on its list. */
  const createOccupation = (name: string) => {
    if (!departmentId) return;
    if (!name) setEditingDepartmentId(departmentId);
    else addOccupation.mutate({ departmentId, name }, { onSuccess: (added) => setValue('occupationId', added.id, { shouldDirty: true }) });
  };

  const onSubmit = async (data: UserFields) => {
    setSubmitError(null);
    const departmentPayload = data.departmentId || undefined;
    const storePayload = data.storeId || undefined;
    const phone = data.phone?.trim() || undefined;
    const dressTypeId = data.dressTypeId || null;
    const reportsToId = data.reportsToId || null;

    if (isEditing && user) {
      const payload: UpdateUserPayload = {};
      if (data.firstName !== user.firstName) payload.firstName = data.firstName;
      if ((data.lastName ?? '') !== (user.lastName ?? '')) payload.lastName = data.lastName ?? '';
      if (data.email.trim().toLowerCase() !== user.email.toLowerCase()) payload.email = data.email;
      if ((phone ?? null) !== ((user.phone?.trim() || null))) payload.phone = phone ?? '';
      if (!isPcEditing && data.role !== user.role) payload.role = data.role;
      if (!isPcEditing && (data.customRoleId || null) !== (user.customRoleId ?? null)) payload.customRoleId = data.customRoleId || null;
      if ((departmentPayload ?? null) !== (user.departmentId ?? null)) payload.departmentId = departmentPayload ?? null;
      if ((data.occupationId || null) !== (user.occupationId ?? null)) payload.occupationId = data.occupationId || null;
      if ((storePayload ?? null) !== (user.storeId ?? null)) payload.storeId = storePayload ?? null;
      if ((data.gender || null) !== (user.gender ?? null)) payload.gender = data.gender || null;
      if (dressTypeId !== (user.dressTypeId ?? null)) payload.dressTypeId = dressTypeId;
      if (reportsToId !== (user.reportsToId ?? null)) payload.reportsToId = reportsToId;
      if (JSON.stringify([...data.weekOffDays].sort()) !== JSON.stringify([...(user.weekOffDays ?? [])].sort())) payload.weekOffDays = data.weekOffDays;
      const employeeId = data.employeeId?.trim().toUpperCase() ?? '';
      if (me?.role === 'ADMIN' && employeeId && employeeId !== (user.employeeId ?? '')) payload.employeeId = employeeId;
      if (me?.role === 'ADMIN' && data.canCompleteAll !== (user.canCompleteAll ?? false)) payload.canCompleteAll = data.canCompleteAll;
      if (canSetQuestionView && data.checklistQuestionView !== (user.checklistQuestionView ?? false)) payload.checklistQuestionView = data.checklistQuestionView;

      if (Object.keys(payload).length === 0) {
        onClose();
        return;
      }
      if (payload.role || payload.customRoleId !== undefined) {
        const fromLabel = user.customRoleId ? (customRoles?.find((r) => r.id === user.customRoleId)?.name ?? ROLE_META[user.role].label) : ROLE_META[user.role].label;
        const toCustomRole = payload.customRoleId ? customRoles?.find((r) => r.id === payload.customRoleId) : undefined;
        const toLabel = toCustomRole ? toCustomRole.name : ROLE_META[payload.role ?? user.role].label;
        const ok = await confirm({
          title: `Change ${fullName(user)} to ${toLabel}?`,
          description: `They go from ${fromLabel} to ${toLabel}. What they can see and do changes right away.`,
          confirmLabel: 'Change role',
        });
        if (!ok) return;
      }
      updateMutation.mutate({ id: user.id, payload }, { onSuccess: onClose, onError: handleSaveError });
      return;
    }

    if (!data.password) return;
    const password = data.password;

    createMutation.mutate(
      {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone,
        password,
        role: data.role,
        customRoleId: data.customRoleId || undefined,
        departmentId: departmentPayload,
        occupationId: data.occupationId || undefined,
        storeId: storePayload,
        gender: data.gender || undefined,
        dressTypeId: dressTypeId ?? undefined,
        reportsToId: reportsToId ?? undefined,
        weekOffDays: data.weekOffDays.length > 0 ? data.weekOffDays : undefined,
        employeeId: data.employeeId?.trim().toUpperCase() || undefined,
        sendSetupCode: emailCode,
      },
      {
        onSuccess: (createdUser) => {
          onCreated?.(createdUser);
          setCreated({ user: createdUser, password, codeSent: createdUser.setupCodeSent });
        },
        onError: handleSaveError,
      },
    );
  };

  function handleSaveError(err: unknown) {
    if (err instanceof Error && /employee id/i.test(err.message)) {
      setError('employeeId', { type: 'server', message: err.message });
      setFocus('employeeId');
      return;
    }
    if (isDuplicateEmail(err) && err instanceof Error && /phone/i.test(err.message)) {
      setError('phone', { type: 'server', message: 'Someone already uses this phone number' });
      setFocus('phone');
      return;
    }
    if (isDuplicateEmail(err)) {
      setError('email', { type: 'server', message: 'Someone already uses this email' });
      setFocus('email');
      return;
    }
    setSubmitError(err instanceof Error ? err.message : `Could not ${isEditing ? 'save' : 'create'} this user.`);
  }

  const picked = departments?.find((d) => d.id === departmentId);
  const departmentName = picked?.name;
  const mainDepartment = picked?.parentId ? departments?.find((d) => d.id === picked.parentId) : picked;
  const mainId = mainDepartment?.id ?? '';
  const subDepartmentOptions = useMemo(
    () => (departments ?? [])
      .filter((d) => !!mainId && d.parentId === mainId && (d.isActive || d.id === departmentId))
      .sort(byShortName)
      .map((d) => ({ value: d.id, label: d.shortName })),
    [departments, mainId, departmentId],
  );
  const occupationChoices = useMemo(() => occupationOptions(departments ?? [], departmentId), [departments, departmentId]);
  const departmentStoreId = picked?.storeId ?? null;
  const departmentStoreName = departmentStoreId ? stores?.find((s) => s.id === departmentStoreId)?.name : undefined;

  const departmentsHere = useMemo(
    () => departments?.filter((d) => !d.parentId && (d.id === mainId || (d.isActive && (!storeId || !d.storeId || d.storeId === storeId)))),
    [departments, storeId, mainId],
  );

  const departmentWarning =
    isDepartmentHead(role) && !departmentId
      ? `${ROLE_META[role].label}s need a department so they can see their team’s work.`
      : null;
  const storeWarning =
    departmentStoreId && storeId && departmentStoreId !== storeId
      ? `${departmentName ?? 'This department'} belongs to ${departmentStoreName ?? 'another store'}, so this is a different store.`
      : null;

  const placementNote = autoPicked
    ? `Reports to was set from ${headDepartmentName}. A late approval in their area is also flagged to this person.`
    : departmentId && !departmentHead && !reportsToPerson
      ? `${departmentName} has no head yet, so pick who they report to or leave it empty.`
      : 'A late approval in their area is also flagged to the person they report to.';

  const modalTitle = created ? 'User created' : isEditing ? 'Edit user' : 'New user';
  const modalDescription = created
    ? `${fullName(created.user)} can now sign in.`
    : isEditing
      ? 'Update their details, role and where they work.'
      : 'Create an account and choose what they can see.';

  return (
    <Modal
      open
      onClose={created ? requestCloseCreated : requestClose}
      title={modalTitle}
      description={modalDescription}
      submit={created ? undefined : { label: isEditing ? 'Save' : 'Create', spokenLabel: isEditing ? 'Save changes' : 'Create user', form: 'user-form', isLoading: isPending }}
      size="lg"
      draggable
    >
      {created ? (
        <PasswordSharedPanel password={created.password} email={created.user.email} codeSent={created.codeSent} onDone={onClose} />
      ) : (
        <>
          <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <fieldset disabled={isPending} className="load-in flex flex-col gap-5 disabled:opacity-60">

              {isEditing && user && (
                <div className="flex justify-center">
                  <AvatarUpload
                    compact
                    name={fullName(user)}
                    src={resolveAvatarUrl(avatarUrl)}
                    isUploading={uploadAvatarMutation.isPending}
                    isRemoving={removeAvatarMutation.isPending}
                    onUpload={(file) => uploadAvatarMutation.mutate({ id: user.id, file }, { onSuccess: (updated) => setAvatarUrl(updated.avatarUrl) })}
                    onRemove={() => removeAvatarMutation.mutate(user.id, { onSuccess: (updated) => setAvatarUrl(updated.avatarUrl) })}
                  />
                </div>
              )}

              <FormGroup title="Basics">
                <Input id="firstName" label="First name" placeholder="e.g. Asha" autoComplete="off" error={errors.firstName?.message} {...register('firstName')} />
                <Input id="lastName" label="Last name" placeholder="Optional" autoComplete="off" error={errors.lastName?.message} {...register('lastName')} />
                <Input id="email" label="Email" type="email" placeholder="name@company.com" autoComplete="off" error={errors.email?.message} {...register('email')} />
                <Input id="phone" label="Phone" type="tel" inputMode="tel" placeholder="Optional" autoComplete="off" error={errors.phone?.message} {...register('phone')} />
                <Input
                  id="employeeId"
                  label="Employee ID"
                  autoComplete="off"
                  autoCapitalize="characters"
                  readOnly={me?.role !== 'ADMIN'}
                  placeholder={user?.employeeId ? undefined : 'Given automatically'}
                  error={errors.employeeId?.message}
                  {...register('employeeId')}
                />
              </FormGroup>

              <FormGroup title="Where they work" note={placementNote}>
                <FormField htmlFor="storeId" label="Store" warning={storeWarning}>
                  <Controller
                    control={control}
                    name="storeId"
                    render={({ field }) => (
                      <Combobox
                        label="Store"
                        id="storeId"
                        value={field.value ?? ''}
                        onChange={(id) => handleStoreChange(id, field.onChange)}
                        isLoading={isStoresLoading}
                        placeholder="Search stores..."
                        emptyOptionLabel="No store"
                        options={(stores ?? []).map((s) => ({ value: s.id, label: s.name }))}
                        onCreateNew={(query) => setCreatingStore(query)}
                        createNewLabel="Create new store"
                        onEditPicked={() => setEditingStoreId(field.value ?? null)}
                      />
                    )}
                  />
                </FormField>

                <FormField htmlFor="departmentId" label="Department" warning={departmentWarning}>
                  <Controller
                    control={control}
                    name="departmentId"
                    render={({ field }) => (
                      <DepartmentField
                        id="departmentId"
                        value={mainId || (field.value ?? '')}
                        onChange={(id) => handleDepartmentChange(id, field.onChange)}
                        departments={departmentsHere}
                        isLoading={isDepartmentsLoading}
                        noneLabel="No department"
                        hideStore={!!storeId && !storeWarning}
                        onCreateNew={() => setCreatingDepartment({ name: '' })}
                        onEditPicked={() => setEditingDepartmentId(mainId)}
                      />
                    )}
                  />
                </FormField>

                {mainDepartment && (
                  <FormField htmlFor="subDepartmentId" label="Sub-department">
                    <Controller
                      control={control}
                      name="departmentId"
                      render={({ field }) => (
                        <Combobox
                          id="subDepartmentId"
                          label="Sub-department"
                          value={picked?.parentId ? picked.id : ''}
                          onChange={(id) => handleDepartmentChange(id || mainId, field.onChange)}
                          placeholder="Search sub-departments..."
                          emptyOptionLabel="No sub-department"
                          options={subDepartmentOptions}
                          onCreateNew={(name) => setCreatingDepartment({ name, parent: mainDepartment })}
                          createNewLabel="Create new sub-department"
                        />
                      )}
                    />
                  </FormField>
                )}
                {mainDepartment && (
                  <FormField htmlFor="occupationId" label="Occupation">
                    <Controller
                      control={control}
                      name="occupationId"
                      render={({ field }) => (
                        <Combobox
                          id="occupationId"
                          label="Occupation"
                          value={field.value}
                          onChange={field.onChange}
                          isLoading={addOccupation.isPending}
                          placeholder="Search occupations..."
                          emptyOptionLabel="No occupation"
                          options={occupationChoices}
                          onCreateNew={createOccupation}
                          createNewLabel="Create new occupation"
                          searchable
                          searchPlaceholder="Search, or type a new one…"
                        />
                      )}
                    />
                  </FormField>
                )}

                <FormField htmlFor="reportsToId" label="Reports to">
                  <Controller
                    control={control}
                    name="reportsToId"
                    render={({ field }) => (
                      <Combobox
                        id="reportsToId"
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          autoFilledHead.current = null;
                        }}
                        label="Reports to"
                        isLoading={isUsersLoading}
                        placeholder="Nobody"
                        emptyOptionLabel="Nobody"
                        options={reportsToOptions}
                      />
                    )}
                  />
                </FormField>
              </FormGroup>

              {!isPcEditing && (
                <FormGroup title="Access">
                  <FormField label="Role" hint={pickedCustomRole ? pickedCustomRole.description ?? undefined : ROLE_META[role].description}>
                    <Controller
                      control={control}
                      name="role"
                      render={({ field }) => (
                        <RolePicker
                          role={field.value}
                          customRoleId={customRoleId}
                          customRoles={customRoles ?? []}
                          roleChoices={roleChoices}
                          onRoleChange={(next) => {
                            field.onChange(next);
                            if (customRoleId) setValue('customRoleId', '', { shouldDirty: true });
                          }}
                          onPickCustomRole={(cr) => {
                            field.onChange(cr.baseRole);
                            setValue('customRoleId', cr.id, { shouldDirty: true });
                          }}
                        />
                      )}
                    />
                  </FormField>

                  {isEditing && me?.role === 'ADMIN' && (
                    <Controller
                      control={control}
                      name="canCompleteAll"
                      render={({ field }) => (
                        <ToggleField
                          id="can-complete-all"
                          label="Can use Complete all"
                          description="Close every open question on checklists they review, with a reason."
                          checked={field.value}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  )}
                </FormGroup>
              )}

              {!isEditing && (
                <FormGroup title="First sign in" note="They sign in with this password once, then choose their own.">
                  <Controller
                    control={control}
                    name="password"
                    render={({ field }) => <PasswordRow id="password" value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} error={errors.password?.message} ref={field.ref} />}
                  />
                  <PasswordActions password={passwordValue ?? ''} onMake={(next) => setValue('password', next, { shouldDirty: true, shouldValidate: true })} />
                  <ToggleField
                    id="send-setup-code"
                    label="Also email them a code"
                    description="6 digits, good for 24 hours. They can set a password with it instead."
                    checked={emailCode}
                    onChange={setEmailCode}
                  />
                </FormGroup>
              )}

              <FormGroup title="Checklists" note="Gender and dress type pick the right uniform list in audits.">
                <FormField label="Gender">
                  <Controller
                    control={control}
                    name="gender"
                    render={({ field }) => (
                      <SelectDropdown
                        label="Gender"
                        aria-label="Gender"
                        options={GENDER_CHOICES}
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          const picked = dressTypes?.find((t) => t.id === getValues('dressTypeId'));
                          if (picked?.gender && value && picked.gender !== value) {
                            setValue('dressTypeId', '', { shouldDirty: true });
                          }
                        }}
                      />
                    )}
                  />
                </FormField>

                <FormField htmlFor="dressTypeId" label="Dress type">
                  <Controller
                    control={control}
                    name="dressTypeId"
                    render={({ field }) => (
                      <Combobox
                        label="Dress type"
                        id="dressTypeId"
                        value={field.value}
                        onChange={field.onChange}
                        isLoading={isDressTypesLoading}
                        placeholder="Not set"
                        emptyOptionLabel="Not set"
                        options={dressTypeOptions}
                        onCreateNew={(query) => setCreatingDressType(query)}
                        createNewLabel="Create new type"
                      />
                    )}
                  />
                </FormField>

                {canSetQuestionView && (
                  <Controller
                    control={control}
                    name="checklistQuestionView"
                    render={({ field }) => (
                      <ToggleField
                        id="checklist-question-view"
                        label="Show questions, not checklist names"
                        description="Suits people who fill many checklists."
                        checked={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                )}

                <FormField
                  stack
                  label="Week off"
                  error={errors.weekOffDays?.message}
                >
                  <Controller
                    control={control}
                    name="weekOffDays"
                    render={({ field }) => (
                      <WeekdayPicker value={field.value} onChange={field.onChange} tone="off" maxSelected={6} noneText={inheritedOff ? `Follows ${inheritedOff.from}: off ${formatWeekdays(inheritedOff.days)}. Tap a day to set their own.` : undefined} aria-label="Weekly days off" />
                    )}
                  />
                </FormField>
              </FormGroup>

              {isEditing && (
                <FormGroup>
                  <FormActions actions={[{ label: 'Reset password', icon: KeyRound, onClick: () => setResettingPassword(true) }]} />
                </FormGroup>
              )}
            </fieldset>

            {submitError && <InlineError message={submitError} />}
          </form>

        </>
      )}

      {resettingPassword && user && <ResetPasswordDialog user={user} onClose={() => setResettingPassword(false)} />}

      {creatingDepartment !== null && (
        <DepartmentForm
          nested
          onClose={() => setCreatingDepartment(null)}
          prefillName={creatingDepartment.name}
          parent={creatingDepartment.parent}
          prefillStoreId={storeId}
          onCreated={(createdDept) => handleDepartmentChange(createdDept.id, (value) => setValue('departmentId', value, { shouldValidate: true, shouldDirty: true }), createdDept.storeId)}
        />
      )}

      {editingDepartmentId && departments?.find((d) => d.id === editingDepartmentId) && (
        <DepartmentForm nested department={departments.find((d) => d.id === editingDepartmentId)} onClose={() => setEditingDepartmentId(null)} />
      )}

      {editingStoreId && stores?.find((s) => s.id === editingStoreId) && (
        <StoreForm nested store={stores.find((s) => s.id === editingStoreId)} onClose={() => setEditingStoreId(null)} />
      )}

      {creatingDressType !== null && (
        <DressTypeFormDialog
          nested
          prefillName={creatingDressType}
          onClose={() => setCreatingDressType(null)}
          onCreated={(created) => setValue('dressTypeId', created.id, { shouldValidate: true, shouldDirty: true })}
        />
      )}

      {creatingStore !== null && (
        <StoreForm
          nested
          onClose={() => setCreatingStore(null)}
          prefillName={creatingStore}
          onCreated={(createdStore) => setValue('storeId', createdStore.id, { shouldValidate: true, shouldDirty: true })}
        />
      )}
    </Modal>
  );
};
