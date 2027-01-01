import { useState, type FormEventHandler, type ReactNode, type Ref } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { AlertCircle, Check, Lightbulb, Plus, Route } from 'lucide-react';
import type { Department } from '../../../../api/departments';
import type { Tag } from '../../../../api/tags';
import type { CaptureMethod } from '../../../../api/ticket';
import type { AssignableUser } from '../../../../api/users';
import { Button, Modal } from '../../../../components';
import type { ListOption } from '../../../../components/dropdown/OptionList';
import { AssigneeField } from '../../../assignees/AssigneeField';
import { LabelsDropdown } from '../../../tags/LabelsDropdown';
import { PhoneChooseSheet } from '../../../tasks/phone/form/PhoneChooseSheet';
import { PhoneDueRow } from '../../../tasks/phone/form/PhoneDueRow';
import { PhoneFormGroup, PhoneFormRow } from '../../../tasks/phone/form/PhoneFormRow';
import { LabelsValue, PeopleValue } from '../../../tasks/phone/form/PhoneFormValues';
import { PhonePickRow } from '../../../tasks/phone/form/PhonePickRow';
import { PhoneTextField } from '../../../tasks/phone/form/PhoneTextField';
import { PhonePage } from '../../../tasks/phone/PhonePage';
import { TicketPriorityChipPicker } from '../../form/TicketPriorityChipPicker';
import type { TicketFields } from '../../form/ticketFormSchema';
import { PhotoAttachments } from '../../TicketStatusRemarkDialog';
import { personName } from '../phoneTicketDisplay';

type ErrorField = 'title' | 'description' | 'categoryId' | 'subcategoryId' | 'departmentId' | 'dueDate';

interface PhoneNewTicketProps {
  formRef: Ref<HTMLFormElement>;
  control: Control<TicketFields>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isDraft: boolean;
  /** Auto: the category decides where it goes. Otherwise a team or a person is picked. */
  auto: boolean;
  onSwitch: () => void;
  errors: Partial<Record<ErrorField, string>>;
  photos: { list: File[]; onAdd: (files: FileList | null, method: CaptureMethod) => void; onRemove: (index: number) => void };
  suggestion: { text: string; onUse: () => void } | null;
  category: { value: string; options: ListOption[]; hasProblems: (id: string) => boolean; onChange: (id: string) => void; onCreateNew?: () => void };
  problem: { value: string; options: ListOption[]; onChange: (id: string) => void };
  team: { value: string; departments?: Department[]; onChange: (id: string) => void; onCreateNew?: () => void };
  /** Left out for people who may only name a team. */
  person: { value: string; users?: AssignableUser[]; isLoading: boolean; onChange: (ids: string[]) => void } | null;
  due: { value: Date | null; onChange: (due: Date | null) => void; placeholder?: string };
  priority: { value: TicketFields['priority']; onChange: (priority: TicketFields['priority']) => void };
  labels: { tags: Tag[]; ids: string[]; onChange: (ids: string[]) => void; canCreate: boolean } | null;
  /** Where it goes, then who acts on it first. */
  route: { to: string; then: string } | null;
  missing: string[];
  /** Create was pressed, so what is missing is worth saying. */
  tried: boolean;
  failure?: string;
  busy: 'create' | 'draft' | null;
  dirty: boolean;
  onSaveDraft: () => void;
  onDiscard: () => void;
  children?: ReactNode;
}

const RowError = ({ text }: { text?: string }) => (text ? (
  <p role="alert" className="flex items-center gap-1.5 pr-4 pb-3 text-sm font-medium text-danger">
    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
    {text}
  </p>
) : null);

const LINK_CLASS =
  'flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-display font-semibold text-primary-700 outline-none transition-colors duration-150 ease-out active:bg-primary-500/10 focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:opacity-50 dark:text-primary-300';

const FootStatus = ({ missing, tried, failure }: Pick<PhoneNewTicketProps, 'missing' | 'tried' | 'failure'>) => {
  if (failure) return <p role="alert" className="t-meta font-medium break-words text-danger">{failure}</p>;
  if (!missing.length) return <p role="status" className="flex items-center gap-1.5 t-meta font-display font-semibold text-success"><Check className="size-4" aria-hidden="true" />Ready to send</p>;
  return tried ? <p role="status" className="t-meta text-text-muted">Still needed: {missing.join(', ')}</p> : null;
};

/** A new ticket on a phone: say what is wrong, pick what it is about, and send. */
export const PhoneNewTicket = ({
  formRef, control, onSubmit, isDraft, auto, onSwitch, errors, photos, suggestion, category, problem, team, person, due, priority, labels, route,
  missing, tried, failure, busy, dirty, onSaveDraft, onDiscard, children,
}: PhoneNewTicketProps) => {
  const [typing, setTyping] = useState(false);
  const [choosing, setChoosing] = useState<'category' | 'problem' | null>(null);
  const [leaving, setLeaving] = useState(false);
  const isBusy = busy !== null;
  const leave = () => {
    if (isBusy) return;
    if (dirty) setLeaving(true);
    else onDiscard();
  };
  const labelOf = (options: ListOption[], id: string) => options.find((o) => o.value === id)?.label;
  const given = person?.value ? personName(person.users?.find((u) => u.id === person.value)) : undefined;
  const categoryOptions = auto ? category.options : [{ value: '', label: 'None' }, ...category.options];

  const categoryRows = (
    <>
      <div data-field="categoryId">
        <PhoneFormRow label="Category" disabled={isBusy} placeholder={auto ? 'Choose' : 'None'} value={labelOf(category.options, category.value)} onClick={() => setChoosing('category')} />
        <RowError text={errors.categoryId} />
      </div>
      {problem.options.length > 0 && (
        <div data-field="subcategoryId">
          <PhoneFormRow label="Problem" disabled={isBusy} value={labelOf(problem.options, problem.value)} onClick={() => setChoosing('problem')} />
          <RowError text={errors.subcategoryId} />
        </div>
      )}
    </>
  );
  const dueRow = (
    <div data-field="dueDate">
      <PhoneDueRow value={due.value} onChange={due.onChange} minDate={new Date()} disabled={isBusy} placeholder={due.placeholder} />
      <RowError text={errors.dueDate} />
    </div>
  );

  return (
    <PhonePage
      title={isDraft ? 'Finish draft' : 'New ticket'}
      description="Say what is wrong and what it is about"
      leave="close"
      onLeave={leave}
      typing={typing}
      onTyping={setTyping}
      footer={(
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <FootStatus missing={missing} tried={tried} failure={failure} />
          <div className="flex gap-2">
            <Button size="lg" variant="outline" className="shrink-0 px-4 font-display" disabled={isBusy} isLoading={busy === 'draft'} onClick={onSaveDraft}>{isDraft ? 'Update draft' : 'Save draft'}</Button>
            <Button type="submit" form="ticket-form" size="lg" className="min-w-0 flex-1 px-3 font-display" disabled={isBusy} isLoading={busy === 'create'}>Create ticket</Button>
          </div>
        </div>
      )}
    >
      <form ref={formRef} id="ticket-form" noValidate aria-busy={isBusy} onSubmit={onSubmit} className="flex flex-col gap-3">
        <PhoneFormGroup>
          <div data-field="title">
            <Controller
              control={control}
              name="title"
              render={({ field }) => (
                <PhoneTextField isTitle label="What is wrong?" name={field.name} value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} placeholder="e.g. Card machine not printing" error={errors.title} disabled={isBusy} />
              )}
            />
          </div>
          <div data-field="description">
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <PhoneTextField label={auto ? 'Details (optional)' : 'Details'} name={field.name} value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} placeholder="Where, and since when?" error={errors.description} disabled={isBusy} />
              )}
            />
          </div>
          <div className="py-1 pr-4 has-[img]:pb-3"><PhotoAttachments plain photos={photos.list} onAddPhotos={photos.onAdd} onRemovePhoto={photos.onRemove} /></div>
        </PhoneFormGroup>

        {suggestion && (
          <PhoneFormGroup>
            <div role="status" className="flex items-center gap-3 py-3 pr-4">
              <Lightbulb className="size-5 shrink-0 text-text-secondary" aria-hidden="true" />
              <p className="flex min-w-0 flex-1 flex-col text-sm">
                <span className="text-text-muted">Looks like</span>
                <span className="font-semibold break-words text-text">{suggestion.text}</span>
              </p>
              <button
                type="button"
                onClick={suggestion.onUse}
                className="relative flex h-9 shrink-0 cursor-pointer items-center rounded-full bg-primary-600 px-4 text-sm font-display font-semibold text-white outline-none transition-[background-color,scale] duration-150 ease-out after:absolute after:-inset-1.5 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40"
              >
                Use it
              </button>
            </div>
          </PhoneFormGroup>
        )}

        <PhoneFormGroup>
          {auto && categoryRows}
          {!auto && (
            <div data-field="departmentId">
              <PhonePickRow
                label="Team"
                title="Which team?"
                searchPlaceholder="Search teams"
                disabled={isBusy}
                isLoading={!team.departments}
                options={(team.departments ?? []).map((d) => ({ value: d.id, label: d.name }))}
                selected={team.value ? [team.value] : []}
                onChange={([id]) => team.onChange(id ?? '')}
                actions={team.onCreateNew ? [{ key: 'new', label: 'New team', icon: Plus, tone: 'primary', onSelect: team.onCreateNew }] : undefined}
              />
              <RowError text={errors.departmentId} />
            </div>
          )}
          {!auto && person && (
            <AssigneeField
              single
              selectedIds={person.value ? [person.value] : []}
              onChange={person.onChange}
              users={person.users}
              isLoading={person.isLoading}
              pickerTitle="Who does it?"
              emptyText="Nobody is in this team yet"
              trigger={<PhoneFormRow label="Person" disabled={isBusy} placeholder="Anyone in the team" value={given && <PeopleValue names={[given]} />} />}
            />
          )}
          {dueRow}
          {!auto && categoryRows}
          {!auto && labels && (labels.canCreate || labels.tags.length > 0) && (
            <LabelsDropdown
              plain
              tags={labels.tags}
              selectedIds={labels.ids}
              onChange={labels.onChange}
              canCreate={labels.canCreate}
              trigger={<PhoneFormRow label="Labels" placeholder="None" disabled={isBusy} value={labels.ids.length > 0 && <LabelsValue tags={labels.ids.flatMap((id) => labels.tags.find((t) => t.id === id) ?? [])} />} />}
            />
          )}
        </PhoneFormGroup>

        {!auto && (
          <PhoneFormGroup>
            <div className="flex flex-col gap-2 pt-3 pr-4 pb-4">
              <span className="text-sm text-text-muted">Priority</span>
              <TicketPriorityChipPicker oneLine value={priority.value} onChange={priority.onChange} />
            </div>
          </PhoneFormGroup>
        )}

        {route && (
          <p role="status" className="flex items-start gap-2 px-1 text-sm text-text-secondary">
            <Route className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden="true" />
            <span><span className="font-semibold text-text">Goes to {route.to}.</span> {route.then}</span>
          </p>
        )}

        <button type="button" onClick={onSwitch} disabled={isBusy} className={LINK_CLASS}>
          {auto ? 'Send to a team or person instead' : 'Pick a category instead'}
        </button>
      </form>

      {choosing === 'category' && (
        <PhoneChooseSheet
          allowInitial
          title="What is it about?"
          description={auto ? 'It decides which team gets it.' : 'It helps to find the ticket later.'}
          options={categoryOptions}
          initial={category.value || (auto ? undefined : '')}
          searchPlaceholder="Search, like printer or Wi-Fi"
          emptyText="No categories yet"
          actions={category.onCreateNew ? [{ key: 'new', label: 'New category', icon: Plus, tone: 'primary', onSelect: () => { setChoosing(null); category.onCreateNew?.(); } }] : undefined}
          confirmLabel={(option) => (option ? (option.value ? `Choose ${option.label}` : 'No category') : 'Choose one')}
          onCancel={() => setChoosing(null)}
          onConfirm={(id) => { category.onChange(id); setChoosing(id && category.hasProblems(id) ? 'problem' : null); }}
        />
      )}
      {choosing === 'problem' && problem.options.length > 0 && (
        <PhoneChooseSheet
          allowInitial
          title="What is the problem?"
          description={labelOf(category.options, category.value) ?? ''}
          options={problem.options}
          initial={problem.value || undefined}
          searchPlaceholder="Search the problem"
          confirmLabel={(option) => (option ? `Choose ${option.label}` : 'Choose one')}
          onCancel={() => setChoosing(null)}
          onConfirm={(id) => { problem.onChange(id); setChoosing(null); }}
        />
      )}
      {leaving && (
        <Modal
          open
          onClose={() => setLeaving(false)}
          title="Keep this ticket?"
          description="Save it as a draft and send it later, or discard it."
          closeButtonClassName="sr-only focus-visible:not-sr-only"
          headerClassName="border-b-0 pb-2"
          bodyClassName="p-0"
          footerClassName="border-t-0"
          footer={(
            <div className="flex w-full gap-2">
              <Button size="lg" variant="outline" className="flex-1 font-display" onClick={() => { setLeaving(false); onDiscard(); }}>Discard</Button>
              <Button size="lg" className="flex-1 font-display" onClick={() => { setLeaving(false); onSaveDraft(); }}>Save draft</Button>
            </div>
          )}
        >
          {null}
        </Modal>
      )}
      {children}
    </PhonePage>
  );
};
