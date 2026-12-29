import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Check, ChevronRight, ClipboardCheck, ListChecks, Shirt, UserRoundPen, Users, type LucideIcon } from 'lucide-react';
import { Avatar, Button, IconChip, Modal, PersonFacts } from '../../../components';
import { avatarColorClass } from '../../../lib/avatarColors';
import type { DressTypeOverview } from '../../../api/dressTypes';
import { peopleCount } from '../users/userDisplay';
import { auditPath, offText, wearerText } from './dressTypeDisplay';

const Section = ({ icon: Icon, title, subtitle, action, children }: { icon: LucideIcon; title: string; subtitle: string; action?: ReactNode; children?: ReactNode }) => (
  <section aria-label={title} className="flex flex-col gap-2">
    <div className="flex items-start gap-2">
      <Icon size={16} className="mt-0.5 shrink-0 text-text-muted" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="t-card font-display font-semibold text-text">{title}</h3>
        <p className="t-meta text-text-muted tabular-nums">{subtitle}</p>
      </div>
      {action}
    </div>
    {children}
  </section>
);

/** One dress type opened up: what is checked, who is checked for it, and the audits it comes from. */
export const DressTypeDetailsDialog = ({ type, onEditPeople, onClose }: { type: DressTypeOverview; onEditPeople: (type: DressTypeOverview) => void; onClose: () => void }) => {
  const { name, items, people, audits, source } = type;
  return (
    <Modal
      open
      onClose={onClose}
      icon={<Shirt size={20} aria-hidden />}
      title={name}
      description={[wearerText(type), source === 'AUDIT' ? 'From your uniform audit' : 'Added by hand', offText(type)].filter(Boolean).join(' · ')}
      size="lg"
      bodyClassName="gap-5"
    >
      <Section icon={ListChecks} title="What to check" subtitle={items.length > 0 ? `${items.length} ${items.length === 1 ? 'item' : 'items'}, ticked for each person` : 'No list yet. Add one on a question of an audit.'}>
        {items.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {items.map((item) => (
              <li key={item} className="flex max-w-full"><IconChip icon={Check} tone="bg-success-strong" label={item} /></li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        icon={Users}
        title="People"
        subtitle={people.length > 0 ? `${peopleCount(people.length)}, checked on this list` : source === 'AUDIT' ? 'Nobody yet. Pick who is checked on this list.' : 'Nobody has this type yet'}
        action={<Button variant="outline" size="sm" onClick={() => onEditPeople(type)} className="shrink-0 pointer-coarse:h-11"><UserRoundPen aria-hidden />{people.length > 0 ? 'Edit people' : 'Pick people'}</Button>}
      >
        {people.length > 0 && (
          <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
            {people.map((person) => (
              <li key={person.id} className="flex min-h-13 items-center gap-3 py-1.5">
                <Avatar name={person.name} size="md" className={avatarColorClass(person.name)} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="t-card font-semibold leading-snug text-text break-words">{person.name}</span>
                  <PersonFacts occupation={person.occupation} store={person.store} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {audits.length > 0 && (
        <Section icon={ClipboardCheck} title="Used in" subtitle="Open the audit to change what is checked">
          <ul className="-mx-2 flex flex-col gap-1">
            {audits.map((audit) => (
              <li key={audit.id}>
                <Link
                  to={auditPath(audit.id)}
                  className="flex min-h-12 items-center gap-3 rounded-xl p-2 text-text outline-none transition-colors duration-150 ease-out hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
                >
                  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-solid-checklist text-white"><ClipboardCheck size={16} /></span>
                  <span className="min-w-0 flex-1 break-words t-card font-semibold leading-snug">{audit.name}</span>
                  {!audit.isActive && <span className="shrink-0 t-meta text-text-muted">Paused</span>}
                  <ChevronRight size={16} className="shrink-0 text-text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Modal>
  );
};
