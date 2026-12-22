import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { Button, Modal } from '../../../../components';

export interface DetailFact {
  label: string;
  value: string;
  to?: string;
}

interface DetailSheetProps {
  title: string;
  line: string;
  lead?: ReactNode;
  menu?: ReactNode;
  facts: DetailFact[];
  onEdit?: () => void;
  onClose: () => void;
  children?: ReactNode;
}

const FACT = 'flex min-h-12 items-center gap-3 border-b border-border/60 py-2 last:border-b-0';

const FactBody = ({ label, value }: DetailFact) => (
  <>
    <span className="w-28 shrink-0 t-meta text-text-muted">{label}</span>
    <span className="min-w-0 flex-1 break-words text-sm font-semibold text-text">{value}</span>
  </>
);

/** What a phone row opens: everything the desktop card shows, with one main action. */
export const DetailSheet = ({ title, line, lead, menu, facts, onEdit, onClose, children }: DetailSheetProps) => (
  <Modal
    open
    onClose={onClose}
    title={title}
    hideHeader
    footer={onEdit && <Button onClick={onEdit}>Edit</Button>}
  >
    <div className="flex items-center gap-3">
      {lead}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="break-words t-section font-display font-bold leading-snug text-text">{title}</p>
        <p className="t-meta text-text-muted">{line}</p>
      </div>
      {menu}
    </div>
    {children}
    <div className="flex flex-col">
      {facts.map((fact) => fact.to ? (
        <Link
          key={fact.label}
          to={fact.to}
          onClick={onClose}
          className={`${FACT} outline-none transition-colors duration-150 hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-primary-500/40`}
        >
          <FactBody {...fact} />
          <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />
        </Link>
      ) : (
        <div key={fact.label} className={FACT}><FactBody {...fact} /></div>
      ))}
    </div>
  </Modal>
);
