import { useRef, type ComponentProps, type FormEventHandler, type ReactNode } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { ShieldQuestion } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '../../../../components';
import { DETAIL_FOOTER_CLASS, DETAIL_SHEET_CLASS } from '../../../../components/detailLayout';
import type { Department } from '../../../../api/departments';
import type { Tag } from '../../../../api/tags';
import type { AssignableUser } from '../../../../api/users';
import { AssigneeField } from '../../../assignees/AssigneeField';
import { LabelsDropdown } from '../../../tags/LabelsDropdown';
import { AttachFilesToolbar } from '../../AttachFilesToolbar';
import { StagedFileChips } from '../../../../components/attachmentGrid';
import type { TaskFields } from '../../TaskForm';
import { TaskFormDepartmentField } from '../../TaskFormDepartmentField';
import { PHONE_PAGE_TINT } from '../phoneTaskDisplay';
import { PhoneDueRow } from './PhoneDueRow';
import { PhoneFormHeader } from './PhoneFormHeader';
import { PhoneFormPriority } from './PhoneFormPriority';
import { PhoneFormGroup, PhoneFormRow } from './PhoneFormRow';
import { LabelsValue, PeopleValue, TeamsValue } from './PhoneFormValues';
import { PhoneRepeatRow } from './PhoneRepeatRow';
import { PhoneTextField } from './PhoneTextField';

interface PhoneNewTaskProps {
  control: Control<TaskFields>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onLeave: () => void;
  errors: { title?: string; department?: string };
  files: { list: File[]; onAdd: (files: FileList) => void; onRemove: (index: number) => void };
  team: {
    id: string;
    ids: string[];
    multiple: boolean;
    onChange: (id: string, apply: (value: string) => void) => void;
    onChangeMany: (ids: string[], apply: (value: string) => void) => void;
    departments?: Department[];
    isLoading: boolean;
    peopleCount: (departmentId: string) => number;
    onCreateNew?: () => void;
    fieldId: string;
  };
  /** Who has to say yes before work starts, when somebody does. */
  approvalNote: string | null;
  people: { canName: boolean; ids: string[]; onChange: (ids: string[]) => void; users?: AssignableUser[]; isLoading: boolean };
  due: { value: Date | null; onChange: (due: Date | null) => void };
  repeat: ComponentProps<typeof PhoneRepeatRow>;
  labels: { tags: Tag[]; ids: string[]; onChange: (ids: string[]) => void; canCreate: boolean };
  status: ReactNode;
  busy: 'create' | 'draft' | null;
  onSaveDraft: (() => void) | null;
  onCreate: () => void;
  children?: ReactNode;
}

const nameOf = (u: AssignableUser) => `${u.firstName} ${u.lastName ?? ''}`.trim();

/** A new delegation on a phone: a full page of rows, in the same look as editing one. */
export const PhoneNewTask = ({
  control, onSubmit, onLeave, errors, files, team, approvalNote, people, due, repeat, labels, status, busy, onSaveDraft, onCreate, children,
}: PhoneNewTaskProps) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const isBusy = busy !== null;
  const teamNames = team.ids.flatMap((id) => team.departments?.find((d) => d.id === id)?.name ?? []);
  const peopleNames = people.ids.flatMap((id) => { const u = people.users?.find((p) => p.id === id); return u ? [nameOf(u)] : []; });
  const canPickLabels = labels.canCreate || labels.tags.length > 0;

  return (
    <Sheet open onOpenChange={(open) => { if (!open && !isBusy) onLeave(); }}>
      <SheetContent
        ref={sheetRef}
        showCloseButton={false}
        data-full-page
        onOpenAutoFocus={(e) => { e.preventDefault(); sheetRef.current?.focus({ preventScroll: true }); }}
        className={cn(DETAIL_SHEET_CLASS, 'max-sm:border-l-0')}
      >
        <PhoneFormHeader title="New delegation" description="Give someone a piece of work" leave="close" onLeave={() => { if (!isBusy) onLeave(); }} />

        <form
          id="task-form"
          noValidate
          aria-busy={isBusy}
          onSubmit={onSubmit}
          className={cn('flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3', PHONE_PAGE_TINT)}
        >
          <PhoneFormGroup className="shrink-0">
            <Controller
              control={control}
              name="title"
              render={({ field }) => (
                <PhoneTextField isTitle label="Title" name={field.name} value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} placeholder="What needs to be done?" error={errors.title} disabled={isBusy} />
              )}
            />
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <PhoneTextField label="Details (optional)" name={field.name} value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} placeholder="Add more detail" disabled={isBusy} />
              )}
            />
            <div className="flex flex-col gap-2 py-1 pr-4">
              <div className="-ml-3.5 [&>div]:flex-row-reverse [&>div]:justify-end"><AttachFilesToolbar onFiles={files.onAdd} disabled={isBusy} /></div>
              {files.list.length > 0 && <div className="pb-2"><StagedFileChips files={files.list} onRemove={files.onRemove} /></div>}
            </div>
          </PhoneFormGroup>

          <PhoneFormGroup className="shrink-0">
            <div id={team.fieldId}>
              <Controller
                control={control}
                name="departmentId"
                render={({ field }) => (
                  <TaskFormDepartmentField
                    hideLabel
                    value={team.id}
                    onChange={(id) => team.onChange(id, field.onChange)}
                    multiple={team.multiple}
                    selectedIds={team.ids}
                    onChangeMany={(ids) => team.onChangeMany(ids, field.onChange)}
                    peopleCount={team.peopleCount}
                    departments={team.departments}
                    isLoading={team.isLoading}
                    onCreateNew={team.onCreateNew}
                    trigger={<PhoneFormRow label="Team" disabled={isBusy} value={teamNames.length > 0 && <TeamsValue names={teamNames} />} />}
                  />
                )}
              />
              {errors.department && <p role="alert" className="pr-4 pb-3 text-sm font-medium text-danger">{errors.department}</p>}
            </div>
            {people.canName ? (
              <AssigneeField
                selectedIds={people.ids}
                onChange={people.onChange}
                users={people.users}
                isLoading={people.isLoading}
                pickerTitle="Who does it?"
                trigger={<PhoneFormRow label="Assigned to" disabled={isBusy} value={peopleNames.length > 0 && <PeopleValue names={peopleNames} />} />}
              />
            ) : (
              <PhoneFormRow label="Assigned to" disabled placeholder={team.id ? 'Its manager picks' : 'Pick a team first'} />
            )}
            <PhoneDueRow value={due.value} onChange={due.onChange} minDate={new Date()} disabled={isBusy} />
            <PhoneRepeatRow {...repeat} />
          </PhoneFormGroup>

          {approvalNote && (
            <p role="status" className="flex items-start gap-1.5 px-1 text-sm text-text-secondary">
              <ShieldQuestion className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden="true" />
              {approvalNote} Work starts after that.
            </p>
          )}

          <div className="shrink-0">
            <Controller control={control} name="priority" render={({ field }) => <PhoneFormPriority value={field.value} onChange={field.onChange} disabled={isBusy} />} />
          </div>

          {canPickLabels && (
            <PhoneFormGroup className="shrink-0">
              <LabelsDropdown
                plain
                tags={labels.tags}
                selectedIds={labels.ids}
                onChange={labels.onChange}
                canCreate={labels.canCreate}
                trigger={<PhoneFormRow label="Labels" placeholder="None" disabled={isBusy} value={labels.ids.length > 0 && <LabelsValue tags={labels.ids.flatMap((id) => labels.tags.find((t) => t.id === id) ?? [])} />} />}
              />
            </PhoneFormGroup>
          )}
        </form>

        <div className={cn(DETAIL_FOOTER_CLASS, 'flex flex-col gap-2')}>
          {status}
          <div className="flex gap-2">
            {onSaveDraft && (
              <Button type="submit" form="task-form" size="lg" variant="outline" className="shrink-0 px-4 font-display" disabled={isBusy} isLoading={busy === 'draft'} onClick={onSaveDraft}>
                Save draft
              </Button>
            )}
            <Button type="submit" form="task-form" size="lg" className="min-w-0 flex-1 px-3 font-display" disabled={isBusy} isLoading={busy === 'create'} onClick={onCreate}>
              Create delegation
            </Button>
          </div>
        </div>
        {children}
      </SheetContent>
    </Sheet>
  );
};
