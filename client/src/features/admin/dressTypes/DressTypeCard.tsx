import { memo } from 'react';
import { Link } from 'react-router';
import { ChevronRight, CircleOff, CirclePower, Eye, Shirt, UserRoundPen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AvatarStack, BadgeIconTile, CardMenu, CompactCard, COMPACT_CARD_TITLE, EntityCardActions, IconChip, Switch } from '../../../components';
import type { DressType, DressTypeOverview } from '../../../api/dressTypes';
import { peopleCount } from '../users/userDisplay';
import { auditPath, offText, thingsToCheck, wearerText, wearerTone } from './dressTypeDisplay';

/** A taste of the list: whichever of the first few fit whole on one line. */
const ITEMS_SHOWN = 6;

const FOOTER = 'relative z-10 flex h-11 items-center justify-between gap-3 px-4 t-meta font-display font-semibold text-text-secondary';
const FOOTER_ACTION = cn(FOOTER, 'w-full cursor-pointer text-left outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40');

interface DressTypeCardProps {
  type: DressTypeOverview;
  busy: boolean;
  onOpen: (type: DressTypeOverview) => void;
  onEditPeople: (type: DressTypeOverview) => void;
  onToggleActive: (type: DressType) => void;
  onEdit: (type: DressType) => void;
  onDelete: (type: DressType) => void;
}

export const DressTypeCard = memo(({ type, busy, onOpen, onEditPeople, onToggleActive, onEdit, onDelete }: DressTypeCardProps) => {
  const { name, isActive, items, people, audits, source } = type;
  const summary = [wearerText(type), items.length > 0 && thingsToCheck(items.length), offText(type)].filter(Boolean).join(' · ');
  // The faces sit above the card's own tap area, so they open it themselves.
  const faces = people.length > 0 && (
    <button type="button" tabIndex={-1} aria-hidden onClick={() => onOpen(type)} className="flex h-11 cursor-pointer items-center">
      <AvatarStack people={people} max={3} className="-space-x-1.5" />
    </button>
  );
  const peopleText = people.length === 0 ? 'Nobody yet' : peopleCount(people.length);
  const onlyAudit = audits.length === 1 ? audits[0] : undefined;
  const peopleActions = [
    { label: 'Edit people', icon: UserRoundPen, onClick: () => onEditPeople(type) },
    { label: 'See its list and people', icon: Eye, onClick: () => onOpen(type) },
  ];

  return (
    <CompactCard
      busy={busy}
      lead={<BadgeIconTile icon={Shirt} tone={wearerTone(type)} size="md" />}
      title={
        <button type="button" onClick={() => onOpen(type)} className={cn(COMPACT_CARD_TITLE, 'group-hover:text-primary-600 dark:group-hover:text-primary-300', isActive ? 'text-text' : 'text-text-muted')}>
          {name}
        </button>
      }
      tags={<span className="t-meta font-display text-text-muted tabular-nums">{summary}</span>}
      phoneLine={[summary]}
      phoneAside={faces}
      menu={source === 'AUDIT' ? <CardMenu name={name} items={peopleActions} /> : (
        <EntityCardActions
          onEdit={() => onEdit(type)}
          onDelete={() => onDelete(type)}
          isDeleting={busy}
          editLabel={`Edit ${name}`}
          deleteLabel={`Delete ${name}`}
          extraItems={[...peopleActions, { label: isActive ? 'Turn off' : 'Turn on', icon: isActive ? CircleOff : CirclePower, onClick: () => onToggleActive(type) }]}
        />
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
      <div className="flex h-7 min-w-0 flex-wrap items-center gap-1.5 overflow-hidden">
        {items.length === 0 && <span className="t-meta font-display text-text-light">No list yet</span>}
        {items.slice(0, ITEMS_SHOWN).map((item) => <IconChip key={item} label={item} title={item} />)}
      </div>
      <div className="mt-auto flex min-h-8 items-center justify-between gap-3">
        <AvatarStack people={people} max={5} className="-space-x-1.5" />
        <span className={cn('t-meta font-display font-semibold tabular-nums', people.length === 0 ? 'text-text-light' : 'text-text-secondary')}>{peopleText}</span>
      </div>
    </CompactCard>
  );
});
DressTypeCard.displayName = 'DressTypeCard';
