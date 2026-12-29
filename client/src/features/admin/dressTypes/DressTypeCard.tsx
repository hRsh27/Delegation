import { memo } from 'react';
import { Link } from 'react-router';
import { ChevronRight, CircleOff, CirclePower, ClipboardCheck, Eye, ListChecks, Pencil, Shirt, UserRound, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BadgeIconTile, CardFact, CardFacts, CardMenu, CompactCard, COMPACT_CARD_TITLE, EntityCardActions, MUTED_TONE, Switch, badgeTone } from '../../../components';
import type { DressType, DressTypeOverview } from '../../../api/dressTypes';
import { peopleCount } from '../users/userDisplay';
import { auditPath, offText, thingsToCheck, wearerText } from './dressTypeDisplay';

const FOOTER = 'relative z-10 flex h-11 items-center justify-between gap-3 px-4 t-meta font-display font-semibold text-text-secondary';
const FOOTER_ACTION = cn(FOOTER, 'w-full cursor-pointer text-left outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40');

interface DressTypeCardProps {
  type: DressTypeOverview;
  busy: boolean;
  onOpen: (type: DressTypeOverview) => void;
  onToggleActive: (type: DressType) => void;
  onEdit: (type: DressType) => void;
  onDelete: (type: DressType) => void;
}

export const DressTypeCard = memo(({ type, busy, onOpen, onToggleActive, onEdit, onDelete }: DressTypeCardProps) => {
  const { name, isActive, items, people, audits, source } = type;
  const wearer = wearerText(type);
  const off = offText(type);
  const peopleText = people.length === 0 ? 'Nobody yet' : peopleCount(people.length);
  const onlyAudit = audits.length === 1 ? audits[0] : undefined;
  const view = { label: 'See its list and people', icon: Eye, onClick: () => onOpen(type) };

  return (
    <CompactCard
      busy={busy}
      lead={<BadgeIconTile icon={Shirt} tone={isActive ? badgeTone(type.id) : MUTED_TONE} size="md" />}
      title={
        <button type="button" onClick={() => onOpen(type)} className={cn(COMPACT_CARD_TITLE, 'group-hover:text-primary-600 dark:group-hover:text-primary-300', isActive ? 'text-text' : 'text-text-muted')}>
          {name}
        </button>
      }
      tags={
        <span className="flex items-center gap-1.5 t-meta font-display text-text-muted">
          <UserRound className="size-4 shrink-0" aria-hidden />
          {[wearer ?? 'Men and women', source === 'AUDIT' && off].filter(Boolean).join(' · ')}
        </span>
      }
      phoneLine={[wearer, peopleText, items.length > 0 && thingsToCheck(items.length), off]}
      menu={source === 'TYPE' ? (
        <EntityCardActions
          onEdit={() => onEdit(type)}
          onDelete={() => onDelete(type)}
          isDeleting={busy}
          editLabel={`Edit ${name}`}
          deleteLabel={`Delete ${name}`}
          extraItems={[view, { label: isActive ? 'Turn off' : 'Turn on', icon: isActive ? CircleOff : CirclePower, onClick: () => onToggleActive(type) }]}
        />
      ) : onlyAudit && (
        <CardMenu name={name} items={[view, { label: `Edit in ${onlyAudit.name}`, icon: Pencil, to: auditPath(onlyAudit.id) }]} />
      )}
      footer={source === 'TYPE' ? (
        <label className={cn(FOOTER, 'cursor-pointer')}>
          {isActive ? 'Can be given to people' : 'Turned off'}
          <Switch checked={isActive} disabled={busy} onChange={() => onToggleActive(type)} aria-label={`${name} can be given to people`} />
        </label>
      ) : onlyAudit ? (
        <Link to={auditPath(onlyAudit.id)} className={FOOTER_ACTION}>
          <span className="min-w-0 truncate">From {onlyAudit.name}</span>
          <ChevronRight className="size-4 shrink-0 text-text-muted" aria-hidden />
        </Link>
      ) : (
        <button type="button" onClick={() => onOpen(type)} className={FOOTER_ACTION}>
          From {audits.length} audits
          <ChevronRight className="size-4 shrink-0 text-text-muted" aria-hidden />
        </button>
      )}
    >
      <CardFacts>
        <CardFact icon={Users} name="People" quiet={people.length === 0} className="tabular-nums">{peopleText}</CardFact>
        <CardFact icon={ListChecks} name="What is checked" quiet={items.length === 0} className="tabular-nums">
          {items.length === 0 ? 'No list yet' : thingsToCheck(items.length)}
        </CardFact>
        {source === 'TYPE' && (
          <CardFact icon={ClipboardCheck} name="Audits that use it" quiet={audits.length === 0} wide>
            {audits.length === 0 ? 'Not in any audit' : audits.map((a) => a.name).join(', ')}
          </CardFact>
        )}
      </CardFacts>
    </CompactCard>
  );
});
DressTypeCard.displayName = 'DressTypeCard';
