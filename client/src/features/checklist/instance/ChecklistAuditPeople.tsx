import { useState } from 'react';
import { Ban, Camera, Check, ChevronLeft, ChevronRight, ChevronsUpDown, CornerUpLeft, ListChecks, Search, TriangleAlert, Users, type LucideIcon } from 'lucide-react';
import { IconChip, Modal, PersonFacts } from '../../../components';
import { RadialGauge } from '../../../components/radialGauge/RadialGauge';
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
      className={cn('shrink-0 t-card font-display font-bold tabular-nums', pass ? 'text-success' : 'text-danger')}
      aria-label={missedCritical ? `Score ${auditPct(score)}%, critical item missed` : `Score ${auditPct(score)}%, ${pass ? 'pass' : 'fail'}`}
    >
      {auditPct(score)}%
    </span>
  );
};

const SEARCH_FROM = 8;

const STEP_BUTTON = cn(
  'flex w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary cursor-pointer outline-none',
  'transition-[background-color,color,transform,scale] duration-150 ease-out [-webkit-tap-highlight-color:transparent]',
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

const RING_TONE: Record<AuditStatus, string> = {
  new: 'text-primary-600 dark:text-primary-300',
  progress: 'text-primary-600 dark:text-primary-300',
  photo: 'text-late',
  fix: 'text-danger',
  done: 'text-success',
  flagged: 'text-danger',
  na: 'text-text-light',
};

const ringPercent = ({ status, ticked, total }: Pick<AuditPerson, 'status' | 'ticked' | 'total'>) => {
  if (status === 'na') return 0;
  return total > 0 ? (ticked / total) * 100 : status === 'done' ? 100 : 0;
};

/** A face with how much of the list is ticked drawn around it. */
export const AuditAvatar = ({ person }: { person: Pick<AuditPerson, 'name' | 'status' | 'ticked' | 'total'> }) => (
  <span className="relative shrink-0" aria-hidden>
    <RadialGauge percent={ringPercent(person)} size={46} variant="circle" gradientFrom="currentColor" gradientTo="currentColor" className={RING_TONE[person.status]}>
      <span className={cn('flex size-8 items-center justify-center rounded-full t-meta font-bold text-white', avatarColorClass(person.name), person.status === 'na' && 'opacity-60')}>
        {getInitials(person.name)}
      </span>
    </RadialGauge>
    {person.status === 'done' && (
      <span className="absolute -bottom-0.5 -right-0.5 flex size-4.5 items-center justify-center rounded-full bg-success-strong text-white ring-2 ring-surface">
        <Check size={12} />
      </span>
    )}
  </span>
);

const DETAIL_CHIP: Partial<Record<AuditStatus, { icon: LucideIcon; tone: string }>> = {
  progress: { icon: ListChecks, tone: 'bg-primary-600' },
  photo: { icon: Camera, tone: 'bg-gold-deep' },
  fix: { icon: CornerUpLeft, tone: 'bg-alert' },
  flagged: { icon: TriangleAlert, tone: 'bg-alert' },
  na: { icon: Ban, tone: 'bg-solid-muted' },
};

const PersonName = ({ person: { name, isMe } }: { person: AuditPerson }) => (
  <span className="t-card font-display font-semibold leading-snug text-text line-clamp-2 break-words">
    {name}{isMe && <span className="font-medium text-text-muted"> (You)</span>}
  </span>
);

const PersonRow = ({ person, active, onSelect }: { person: AuditPerson; active: boolean; onSelect: () => void }) => {
  const detail = statusDetail(person);
  return (
    <button
      type="button"
      aria-current={active ? 'true' : undefined}
      onClick={onSelect}
      className={cn(
        'group flex w-full items-center gap-3 rounded-xl p-2 text-left cursor-pointer outline-none',
        'transition-[background-color,transform,scale] duration-150 ease-out active:scale-[0.985] [-webkit-tap-highlight-color:transparent]',
        'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40',
        active ? 'bg-primary-500/10 dark:bg-primary-500/20' : 'hover:bg-surface-hover active:bg-surface-hover',
      )}
    >
      <AuditAvatar person={person} />
      <span className="flex flex-1 min-w-0 flex-col items-start gap-0.5">
        <PersonName person={person} />
        <PersonFacts occupation={person.occupation} store={person.store} dressType={person.dressType} />
        {detail && <IconChip {...DETAIL_CHIP[person.status]} label={detail} className="mt-1" />}
        {!detail && <span className="sr-only">{person.status === 'done' ? 'Checked' : 'Not started'}</span>}
      </span>
      {person.score === null
        ? <ChevronRight size={16} aria-hidden className="shrink-0 text-text-light transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
        : <AuditPersonScore score={person.score} missedCritical={person.missedCritical} />}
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
        <ul className="flex flex-col gap-1 min-h-0 overflow-y-auto custom-scrollbar">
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
    <div className="-mx-1.5 flex items-stretch gap-1 rounded-xl bg-surface-hover/60 p-1">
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
        <AuditAvatar person={current} />
        <span className="flex-1 min-w-0 flex flex-col">
          <PersonName person={current} />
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
