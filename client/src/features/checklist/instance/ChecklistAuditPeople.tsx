import { useState } from 'react';
import { Ban, BriefcaseBusiness, Camera, Check, ChevronLeft, ChevronRight, ChevronsUpDown, Circle, CircleAlert, CircleCheck, CircleDot, CornerUpLeft, Search, Shirt, Store, Users, type LucideIcon } from 'lucide-react';
import { Modal } from '../../../components';
import { Badge } from '../../../components/ui/badge';
import { cn } from '@/lib/utils';
import { avatarColorClass } from '../../../lib/avatarColors';
import { getInitials } from '../../../lib/getInitials';
import { peopleLeftText, statusDetail, type AuditPerson, type AuditStatus } from './ChecklistAuditHelpers';
import { auditPasses, auditPct } from '../auditScore';

export const AuditPersonScore = ({ score, missedCritical = false }: { score: number | null; missedCritical?: boolean }) => {
  if (score === null) return null;
  const pass = auditPasses(score, missedCritical);
  return (
    <span
      className={cn('t-meta font-display font-bold tabular-nums', pass ? 'text-success' : 'text-danger')}
      aria-label={missedCritical ? `Score ${auditPct(score)}%, critical item missed` : `Score ${auditPct(score)}%, ${pass ? 'pass' : 'fail'}`}
    >
      {auditPct(score)}%
    </span>
  );
};

const SEARCH_FROM = 8;

const STEP_BUTTON = cn(
  'flex w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary cursor-pointer outline-none',
  'transition-[background-color,color,transform] duration-150 ease-out [-webkit-tap-highlight-color:transparent]',
  'hover:bg-surface-hover hover:text-text active:bg-surface-hover active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40',
  'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
);

export const AuditStatusChip = ({ status }: { status: AuditStatus }) => {
  switch (status) {
    case 'done':
      return <Badge variant="success"><Check strokeWidth={3} aria-hidden />Done</Badge>;
    case 'photo':
      return <Badge variant="warning"><Camera aria-hidden />Photo needed</Badge>;
    case 'flagged':
      return <Badge variant="warning">Flagged</Badge>;
    case 'fix':
      return <Badge variant="destructive">Sent back</Badge>;
    case 'na':
      return <Badge variant="neutral"><Ban strokeWidth={2.5} aria-hidden />Not applicable</Badge>;
    case 'progress':
      return <Badge variant="default">In progress</Badge>;
    default:
      return <Badge variant="neutral">Not started</Badge>;
  }
};

export const AuditAvatar = ({ name, size, status }: { name: string; size: 'row' | 'panel'; status?: AuditStatus }) => {
  const finished = status === 'done' || status === 'flagged' || status === 'na';
  const muted = status === 'na';
  return (
    <span className="relative shrink-0">
      <span
        aria-hidden
        className={cn(
          'flex items-center justify-center rounded-full font-bold text-white',
          avatarColorClass(name),
          size === 'row' ? 'size-9 t-meta' : 'size-11 sm:size-10 t-meta',
        )}
      >
        {getInitials(name)}
      </span>
      {size === 'panel' && finished && (
        <span
          aria-hidden
          className={cn(
            'absolute -bottom-0.5 -right-0.5 flex items-center justify-center size-4 rounded-full ring-2 ring-surface',
            muted ? 'bg-surface-active text-text-muted' : 'bg-success text-white',
          )}
        >
          {muted ? <Ban size={10} strokeWidth={3} /> : <Check size={10} strokeWidth={3.5} />}
        </span>
      )}
    </span>
  );
};

const STATUS_ICON: Record<AuditStatus, { icon: LucideIcon; label: string; tone: string }> = {
  new:      { icon: Circle,       label: 'Not started',       tone: 'text-text-light' },
  progress: { icon: CircleDot,    label: 'In progress',       tone: 'text-primary-600 dark:text-primary-300' },
  photo:    { icon: Camera,       label: 'Photo needed',      tone: 'text-warning' },
  fix:      { icon: CornerUpLeft, label: 'Sent back',         tone: 'text-danger' },
  done:     { icon: CircleCheck,  label: 'Checked',           tone: 'text-success' },
  flagged:  { icon: CircleAlert,  label: 'Something missing', tone: 'text-danger' },
  na:       { icon: Ban,          label: 'Not applicable',    tone: 'text-text-muted' },
};

const PersonFact = ({ icon: Icon, children }: { icon: LucideIcon; children: string }) => (
  <span className="inline-flex min-w-0 items-start gap-1">
    <Icon size={14} className="mt-0.5 shrink-0 text-text-light" aria-hidden />
    <span className="min-w-0 break-words">{children}</span>
  </span>
);

/** Who someone is, under their name: occupation, store and uniform, each with its small icon. */
const PersonFacts = ({ person: { occupation, store, dressType } }: { person: AuditPerson }) =>
  occupation || store || dressType ? (
    <span className="flex flex-wrap gap-x-2.5 t-meta leading-snug text-text-muted">
      {occupation && <PersonFact icon={BriefcaseBusiness}>{occupation}</PersonFact>}
      {store && <PersonFact icon={Store}>{store}</PersonFact>}
      {dressType && <PersonFact icon={Shirt}>{dressType}</PersonFact>}
    </span>
  ) : null;

const PersonRow = ({ person, active, onSelect }: { person: AuditPerson; active: boolean; onSelect: () => void }) => {
  const { icon: Icon, label, tone } = STATUS_ICON[person.status];
  const detail = statusDetail(person);
  return (
    <button
      type="button"
      aria-current={active ? 'true' : undefined}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 min-h-15 px-2.5 py-2.5 text-left cursor-pointer outline-none',
        'transition-colors duration-150 ease-out [-webkit-tap-highlight-color:transparent]',
        'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40',
        active ? 'bg-primary-500/10 dark:bg-primary-500/15' : 'hover:bg-surface-hover active:bg-surface-hover',
      )}
    >
      <AuditAvatar name={person.name} size="row" />
      <span className="flex flex-1 min-w-0 flex-col gap-0.5">
        <span className="flex items-start gap-2">
          <span className="flex-1 min-w-0 t-card font-semibold leading-snug text-text line-clamp-2 break-words">
            {person.name}{person.isMe && <span className="font-medium text-text-muted"> (You)</span>}
          </span>
          <span className="flex h-5 shrink-0 items-center gap-1.5" title={label}>
            <AuditPersonScore score={person.score} missedCritical={person.missedCritical} />
            <Icon size={18} className={tone} aria-hidden />
            {!detail && <span className="sr-only">{label}</span>}
          </span>
        </span>
        <PersonFacts person={person} />
        {detail && <span className={cn('t-meta font-semibold leading-snug tabular-nums', tone)}>{detail}</span>}
      </span>
    </button>
  );
};

interface AuditPeopleListProps {
  people:     AuditPerson[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
  className?: string;
}

export const AuditPeopleList = ({ people, selectedId, onSelect, className }: AuditPeopleListProps) => {
  const [query, setQuery] = useState('');
  const searchable = people.length > SEARCH_FROM;
  const q = query.trim().toLowerCase();
  const shown = q ? people.filter(p => `${p.name} ${p.occupation ?? ''}`.toLowerCase().includes(q)) : people;

  return (
    <div className={cn('flex flex-col gap-2 min-h-0', className)}>
      {searchable && (
        <label className="relative flex items-center">
          <span className="sr-only">Search people</span>
          <Search size={16} className="absolute left-3 text-text-light pointer-events-none" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={people.some(p => p.occupation) ? 'Search a name or occupation' : 'Search by name'}
            className="field-box pl-9 pr-3"
          />
        </label>
      )}
      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-text-muted">Nobody matches that search.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border/60 min-h-0 overflow-y-auto custom-scrollbar">
          {shown.map(p => (
            <li key={p.id}>
              <PersonRow person={p} active={p.id === selectedId} onSelect={() => onSelect(p.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface AuditPersonPickerProps {
  people:     AuditPerson[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
}

export const AuditPersonPicker = ({ people, selectedId, onSelect }: AuditPersonPickerProps) => {
  const [open, setOpen] = useState(false);
  const index = Math.max(people.findIndex(p => p.id === selectedId), 0);
  const current = people[index];
  if (!current) return null;

  const prev = index > 0 ? people[index - 1] : undefined;
  const next = index < people.length - 1 ? people[index + 1] : undefined;

  return (
    <div className="-mx-1.5 flex items-stretch gap-1 border-y border-border/60 py-1">
      <button
        type="button"
        onClick={() => prev && onSelect(prev.id)}
        disabled={!prev}
        aria-label={prev ? `Previous person: ${prev.name}` : 'No previous person'}
        className={STEP_BUTTON}
      >
        <ChevronLeft size={20} aria-hidden />
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(
          'flex flex-1 min-w-0 items-center gap-3 min-h-14 py-1.5 px-2 rounded-lg text-left cursor-pointer outline-none',
          'transition-colors duration-150 ease-out [-webkit-tap-highlight-color:transparent]',
          'hover:bg-surface-hover active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40',
        )}
      >
        <AuditAvatar name={current.name} size="row" />
        <span className="flex-1 min-w-0 flex flex-col">
          <span className="t-card font-semibold leading-snug text-text line-clamp-2 break-words">
            {current.name}{current.isMe && <span className="font-medium text-text-muted"> (You)</span>}
          </span>
          <span className="t-meta text-text-muted tabular-nums whitespace-nowrap"><span className={current.score === null ? 'max-[359px]:hidden' : 'max-[479px]:hidden'}>Person </span>{index + 1} of {people.length}</span>
        </span>
        <AuditPersonScore score={current.score} missedCritical={current.missedCritical} />
        <ChevronsUpDown size={18} className="shrink-0 text-text-muted" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => next && onSelect(next.id)}
        disabled={!next}
        aria-label={next ? `Next person: ${next.name}` : 'No next person'}
        className={STEP_BUTTON}
      >
        <ChevronRight size={20} aria-hidden />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Choose a person"
        description={peopleLeftText(people)}
        icon={<Users size={18} aria-hidden />}
        size="md"
        bodyClassName="gap-3 px-3 sm:px-5"
      >
        <AuditPeopleList
          people={people}
          selectedId={selectedId}
          onSelect={id => { onSelect(id); setOpen(false); }}
        />
      </Modal>
    </div>
  );
};
