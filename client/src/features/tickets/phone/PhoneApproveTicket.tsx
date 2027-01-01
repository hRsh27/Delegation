import { useState } from 'react';
import { Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Ticket } from '../../../api/ticket';
import { Button, Input, Modal } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneChooseSheet } from '../../tasks/phone/form/PhoneChooseSheet';
import { PhoneFormRow } from '../../tasks/phone/form/PhoneFormRow';
import { MAX_TAT_HOURS, TAT_PRESETS } from '../claim/tatPresets';
import { tatText, wholeHours } from '../claim/ticketClaim';
import { useAssignableUsersQuery } from '../hook';
import { usePeopleOptions } from './usePeopleOptions';

interface PhoneApproveTicketProps {
  ticket: Ticket;
  assignedToMe: boolean;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: (choice: { tatHours: number; assigneeId?: string }) => void;
}

const ANYONE = '';

/** The head's yes on a phone: how long it may take, and who does it if they want to say. */
export const PhoneApproveTicket = ({ ticket, assignedToMe, isPending, onCancel, onConfirm }: PhoneApproveTicketProps) => {
  const asked = wholeHours(ticket.tatHours);
  const askedPreset = TAT_PRESETS.some((p) => p.hours === asked);
  const [other, setOther] = useState(asked !== null && !askedPreset);
  const [typed, setTyped] = useState(asked !== null && !askedPreset ? String(asked) : '');
  const [preset, setPreset] = useState<number | null>(askedPreset ? asked : null);
  const [pickedId, setPickedId] = useState(ANYONE);
  const [choosing, setChoosing] = useState(false);
  const { data: people, isLoading } = useAssignableUsersQuery(ticket.departmentId ?? undefined);
  const options = usePeopleOptions(people);

  const typedHours = /^\d+$/.test(typed) ? Number(typed) : 0;
  const typedOk = typedHours >= 1 && typedHours <= MAX_TAT_HOURS;
  const tatHours = other ? (typedOk ? typedHours : null) : preset;
  const given = ticket.assignee?.firstName;
  const picked = options.find((o) => o.value === pickedId);
  const firstName = picked ? people?.find((p) => p.id === pickedId)?.firstName : given;
  const raiser = ticket.raisedBy?.firstName ?? 'They';

  return (
    <Modal
      open
      onClose={() => { if (!isPending) onCancel(); }}
      title="How long may it take?"
      description={`${asked ? `${raiser} asked for ${tatText(asked)}. ` : ''}The time starts when it is claimed.`}
      closeButtonClassName="sr-only focus-visible:not-sr-only"
      headerClassName="border-b-0 pb-2"
      bodyClassName="gap-3 px-0 py-0"
      footerClassName="border-t-0"
      footer={(
        <Button
          size="lg"
          variant="success"
          className="w-full font-display"
          disabled={!tatHours}
          isLoading={isPending}
          onClick={() => { if (tatHours) { haptic('tap'); onConfirm({ tatHours, assigneeId: pickedId || undefined }); } }}
        >
          {firstName ? `Approve, give to ${firstName}` : 'Approve, open to claim'}
        </Button>
      )}
    >
      <div className="flex flex-col gap-2 px-5">
        <div role="radiogroup" aria-label="Time to finish" className="grid grid-cols-3 gap-2">
          {[...TAT_PRESETS, { hours: null, label: 'Other' }].map(({ hours, label }) => {
            const on = hours === null ? other : !other && preset === hours;
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={isPending}
                onClick={() => { haptic('tap'); setOther(hours === null); if (hours !== null) setPreset(hours); }}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-display font-semibold outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-60 [-webkit-tap-highlight-color:transparent]',
                  on ? 'border-transparent bg-primary-600 text-white' : 'border-border bg-surface text-text-secondary',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {other && (
          <Input
            autoFocus
            inputMode="numeric"
            aria-label="Time to finish, in hours"
            placeholder="For example 36"
            value={typed}
            onChange={(e) => setTyped(e.target.value.trim())}
            suffix={<span className="t-meta text-text-light">hours</span>}
            error={typed && !typedOk ? `Enter whole hours, 1 to ${MAX_TAT_HOURS}` : undefined}
          />
        )}
        {assignedToMe && <p className="t-meta font-medium text-warning">This ticket is assigned to you. If you approve it, PC can see that you approved your own work.</p>}
      </div>
      <div className="flex flex-col pl-5">
        <PhoneFormRow
          label="Who does it"
          className="border-b border-border/50 pr-5 text-base [&>span:first-child]:text-text"
          disabled={isPending}
          placeholder="Anyone in the team"
          value={picked?.label ?? given}
          onClick={() => setChoosing(true)}
        />
      </div>
      {choosing && (
        <PhoneChooseSheet
          allowInitial
          title="Who does it?"
          description="They get an alert. Their time starts when they claim it."
          options={ticket.assigneeId ? options : [{ value: ANYONE, label: 'Anyone in the team', hint: 'First to claim gets it', lead: <PhoneAvatar icon={Users} /> }, ...options]}
          initial={pickedId || ticket.assigneeId || ANYONE}
          searchPlaceholder="Search people"
          emptyText="Nobody is in this team yet"
          isLoading={isLoading}
          confirmLabel={(option) => (option?.value ? `Choose ${people?.find((p) => p.id === option.value)?.firstName ?? option.label}` : 'Anyone in the team')}
          onCancel={() => setChoosing(false)}
          onConfirm={(id) => { setPickedId(id === ticket.assigneeId ? ANYONE : id); setChoosing(false); }}
        />
      )}
    </Modal>
  );
};
