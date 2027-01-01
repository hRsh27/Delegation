import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronDown } from 'lucide-react';
import { ColorIconTile, Input, Modal } from '../../components';
import { Collapse } from '../../components/collapse';
import { cn } from '@/lib/utils';
import type { Category } from '@/api/categories';
import { categoryIconOf } from '../../lib/labelIcons';
import { AssigneeField } from '../assignees/AssigneeField';
import { DepartmentField } from '../departments/DepartmentField';
import { IconGrid } from '../tags/LabelStylePicker';
import { useAssignableUsersQuery } from '../tickets/hook';
import { FormField, FormGroup, ToggleField } from '../../components/form';
import { ChoicePills, DueWithin } from './ChoicePills';
import { PRIORITIES, PRIORITY_CHOICES, hoursField, hoursText } from './categoryChoices';
import { SubcategoriesEditor } from './SubcategoriesEditor';
import { useCategoriesQuery, useCategoryDefaults, useCreateCategoryMutation, useDepartmentsQuery, useUpdateCategoryMutation } from './hook';
import { useDraftSubcategories, useSavedSubcategories, type SubcategoryStore } from './useSubcategories';

const schema = z.object({
  name: z.string().trim().min(1, 'Give the category a name').max(191, 'Keep the name under 191 letters'),
  icon: z.string().nullable(),
  departmentId: z.string().min(1, 'Pick the team that handles it'),
  assigneeIds: z.array(z.string()),
  priority: z.enum(['', ...PRIORITIES]),
  tatHours: hoursField,
  isActive: z.boolean(),
});

type Fields = z.infer<typeof schema>;

const PRIORITY_OPTIONS = [{ value: '' as const, label: 'Not set' }, ...PRIORITY_CHOICES];

interface CategoryFormProps {
  onClose: () => void;
  category?: Category;
  /** Starts a new category from this one. */
  copyOf?: Category;
  onCreated?: (category: Category) => void;
}

const EditCategory = ({ category, ...props }: CategoryFormProps & { category: Category }) => {
  const { data: categories } = useCategoriesQuery();
  const live = categories?.find((c) => c.id === category.id) ?? category;
  return <CategoryFields {...props} category={category} subcategories={useSavedSubcategories(category.id, live.subcategories)} />;
};

const NewCategory = (props: CategoryFormProps) => (
  <CategoryFields {...props} subcategories={useDraftSubcategories(props.copyOf?.subcategories ?? [])} />
);

export const CategoryForm = ({ category, ...props }: CategoryFormProps) =>
  category ? <EditCategory {...props} category={category} /> : <NewCategory {...props} />;

const CategoryFields = ({ onClose, category, copyOf, onCreated, subcategories }: CategoryFormProps & { subcategories: SubcategoryStore }) => {
  const isEditing = !!category;
  const source = category ?? copyOf;
  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();
  const mutation = isEditing ? updateMutation : createMutation;
  const { data: departments, isPending: departmentsLoading } = useDepartmentsQuery();
  const defaults = useCategoryDefaults();
  const [showIcons, setShowIcons] = useState(false);

  const { register, handleSubmit, control, setValue, reset, formState: { errors, isDirty } } = useForm<Fields>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? (copyOf ? `${copyOf.name} copy` : ''),
      icon: source?.icon ?? null,
      departmentId: source?.departmentId?.id ?? defaults.departmentId,
      assigneeIds: source?.assigneeIds?.map((u) => u.id) ?? [],
      priority: (source ? source.priority : defaults.priority) ?? '',
      tatHours: String((source ? source.tatHours : defaults.tatHours) ?? ''),
      isActive: category?.isActive ?? true,
    },
  });

  // The shared defaults can arrive after the form opens. They fill only what has not been touched.
  const { ready, departmentId: teamDefault, priority: priorityDefault, tatHours: hoursDefault } = defaults;
  const fillsDefaults = !source && ready;
  useEffect(() => {
    if (!fillsDefaults) return;
    reset(
      { name: '', icon: null, departmentId: teamDefault, assigneeIds: [], priority: priorityDefault ?? '', tatHours: String(hoursDefault ?? ''), isActive: true },
      { keepDirtyValues: true },
    );
  }, [fillsDefaults, teamDefault, priorityDefault, hoursDefault, reset]);

  const values = useWatch({ control }) as Fields;
  const name = values.name.trim();
  const { data: teamPeople, isLoading: peopleLoading } = useAssignableUsersQuery(values.departmentId || undefined, undefined, undefined, !!values.departmentId);
  const standard = defaults.standardHours ? `Default, ${hoursText(defaults.standardHours)}` : 'Default';
  const change = { shouldDirty: true, shouldValidate: true };

  const onSubmit = (data: Fields) => {
    const payload = {
      ...data,
      priority: data.priority || null,
      tatHours: data.tatHours ? Number(data.tatHours) : null,
    };
    if (category) {
      updateMutation.mutate({ id: category.id, payload }, { onSuccess: onClose });
      return;
    }
    createMutation.mutate(
      {
        ...payload,
        subcategories: subcategories.items.map(({ name: subName, priority, tatHours, assigneeId, departmentId, isActive }) => ({ name: subName, priority, tatHours, assigneeId, departmentId, isActive })),
      },
      { onSuccess: (created) => { onCreated?.(created); onClose(); } },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isEditing ? 'Edit category' : copyOf ? 'Copy category' : 'New category'}
      description="Picking it on a ticket fills in the team, the people and the due time."
      dirty={(isDirty || (!isEditing && subcategories.items.length > (copyOf?.subcategories.length ?? 0))) && !mutation.isPending}
      size="lg"
      draggable
      submit={{ label: isEditing ? 'Save' : 'Create', spokenLabel: isEditing ? 'Save changes' : 'Create category', form: 'category-form', isLoading: mutation.isPending }}
    >
      <form
        id="category-form"
        onSubmit={handleSubmit(onSubmit)}
        className="load-in @container flex flex-col gap-5"
        noValidate
      >

        <FormGroup title="Category">
          <Input id="category-name" label="Name" placeholder="e.g. Fan not working" autoComplete="off" autoFocus={!isEditing} error={errors.name?.message} {...register('name')} />
          <FormField htmlFor="category-icon" label="Icon">
            <button id="category-icon" type="button" aria-expanded={showIcons} onClick={() => setShowIcons((open) => !open)} className="field-box flex cursor-pointer items-center gap-2 text-left">
              <ColorIconTile icon={categoryIconOf({ name, icon: values.icon })} name={name} size="xs" />
              <span className="min-w-0 flex-1 truncate">{values.icon ? 'Your pick' : 'Matches the name'}</span>
              <ChevronDown size={16} className={cn('shrink-0 text-text-muted transition-transform duration-150 ease-out', showIcons && 'rotate-180')} aria-hidden />
            </button>
          </FormField>
          <Collapse open={showIcons}>
            <div className="flex flex-col gap-2 p-4">
              <IconGrid label="Category icon" icon={values.icon ?? ''} solid="bg-primary-600" onIcon={(key) => setValue('icon', key === values.icon ? null : key, change)} />
              {values.icon && <p className="t-meta text-text-muted">Tap it again to go back to the icon that matches the name.</p>}
            </div>
          </Collapse>
          {isEditing && (
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (<ToggleField id="category-active" label="On for new tickets" description="Turn off to hide it. Old tickets keep it." checked={field.value} onChange={field.onChange} />
              )}
            />
          )}
        </FormGroup>

        <FormGroup title="Goes to" note="The first person gets the ticket. With nobody here, the team head picks.">
          <FormField htmlFor="category-department" label="Team" error={errors.departmentId?.message}>
            <Controller
              control={control}
              name="departmentId"
              render={({ field }) => (
                <DepartmentField
                  id="category-department"
                  value={field.value}
                  onChange={(id) => {
                    field.onChange(id);
                    // People belong to one team, so the old team's people do not follow.
                    if (id !== field.value) setValue('assigneeIds', [], change);
                  }}
                  departments={departments}
                  isLoading={departmentsLoading}
                  className={errors.departmentId ? 'border-danger/60' : undefined}
                />
              )}
            />
          </FormField>
          <FormField label="People">
            <Controller
              control={control}
              name="assigneeIds"
              render={({ field }) => (
                <AssigneeField
                  hideLabel
                  allowCreate={false}
                  pickerTitle="People"
                  selectedIds={field.value}
                  onChange={field.onChange}
                  users={teamPeople}
                  isLoading={peopleLoading}
                  emptyText={values.departmentId ? 'Nobody is in this team yet.' : 'Pick a team first to see its people.'}
                />
              )}
            />
          </FormField>
        </FormGroup>

        <FormGroup title="Priority and due time">
          <FormField stack label="Priority">
            <ChoicePills label="Priority" value={values.priority} options={PRIORITY_OPTIONS} onChange={(p) => setValue('priority', p, change)} />
          </FormField>
          <FormField stack label="Due within">
            <DueWithin id="category-hours" value={values.tatHours} onChange={(v) => setValue('tatHours', v, change)} emptyLabel={standard} error={errors.tatHours?.message} />
          </FormField>
        </FormGroup>

        <FormGroup title="Subcategories">
          <div className="form-stack">
            <SubcategoriesEditor store={subcategories} categoryDepartmentId={values.departmentId || undefined} />
          </div>
        </FormGroup>
      </form>
    </Modal>
  );
};
