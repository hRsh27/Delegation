import type { CSSProperties, ReactNode } from 'react';
import { CountBadge } from '../countBadge';
import { RollingCount } from '../rollingCount';
import { ListFilter, FileDown, type LucideIcon } from 'lucide-react';
import { Button } from '../button';
import { Modal } from '../modal';

/** One question of a filter popup, with its answers under it. */
export const OptionSection = ({ label, children, aside }: { icon?: LucideIcon; label: string; children: ReactNode; aside?: ReactNode }) => (
  <section className="flex flex-col gap-2 min-w-0">
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-display font-semibold text-text">{label}</h3>
      {aside}
    </div>
    {children}
  </section>
);

const OptionGlyph = ({ icon: Icon, tone, className = 'size-8 rounded-lg' }: { icon: LucideIcon; tone: string; className?: string }) => (
  <span className={`flex items-center justify-center shrink-0 text-white ${tone} ${className}`}>
    <Icon className="size-4" strokeWidth={2.4} />
  </span>
);

export const OptionSegmented = <T extends string>({ options, value, onChange }: {
  /** `tone` is for options with a colour of their own, such as a status. */
  options: { value: T; label: string; icon: LucideIcon; tone?: string }[];
  value: T;
  onChange: (v: T) => void;
}) => (
  <div
    className={`grid gap-2 grid-cols-[repeat(var(--cols),minmax(0,1fr))] ${options.length > 3 ? 'max-sm:grid-cols-2' : ''}`}
    style={{ '--cols': options.length } as CSSProperties}
  >
    {options.map(({ value: v, label, icon, tone }) => {
      const active = v === value;
      return (
        <button
          key={v}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(v)}
          className={`relative flex items-center justify-center gap-2 h-10 pointer-coarse:h-11 min-w-0 px-2 rounded-lg border t-meta sm:text-xs font-display font-semibold transition-[color,background-color,border-color,scale] duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] [-webkit-tap-highlight-color:transparent] ${
            active
              ? 'border-transparent bg-primary-700 text-white dark:bg-primary-600'
              : 'border-border/60 bg-surface text-text hover:border-border-hover'
          }`}
        >
          {tone && <OptionGlyph icon={icon} tone={tone} className="size-6 rounded-full" />}
          <span className="min-w-0 truncate leading-tight">{label}</span>
        </button>
      );
    })}
  </div>
);

export const OptionSelect = <K extends string>({ labels, value, onChange }: {
  labels: Record<K, string>;
  icons: Record<K, LucideIcon>;
  value: K;
  onChange: (key: K) => void;
}) => (
  <div className="flex flex-wrap gap-2" role="group">
    {(Object.keys(labels) as K[]).map((key) => (
      <ChoiceChip
        key={key}
        active={value === key}
        onClick={() => onChange(key)}
      >
        {labels[key]}
      </ChoiceChip>
    ))}
  </div>
);

export const ChoiceChip = ({ active, onClick, lead, children }: { active: boolean; onClick: () => void; lead?: ReactNode; children: ReactNode }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 h-8 pointer-coarse:h-11 ${lead ? 'pl-1' : 'pl-3'} pr-3 rounded-lg border t-meta font-display font-semibold transition-[color,background-color,border-color,scale] duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] [-webkit-tap-highlight-color:transparent] ${
      active
        ? 'border-transparent bg-primary-700 text-white dark:bg-primary-600'
        : 'border-border/60 bg-surface text-text hover:border-border-hover'
    }`}
  >
    {lead}
    <span className="truncate max-w-[12rem]">{children}</span>
  </button>
);

export const ChoiceIcon = ({ icon: Icon, tone }: { icon: LucideIcon; tone: string }) => (
  <span className={`flex items-center justify-center size-5 sm:size-6 rounded-full text-white shrink-0 ${tone}`}>
    <Icon className="size-2.5 sm:size-3" strokeWidth={2.75} />
  </span>
);

export const ChoiceWrap = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-2">{children}</div>;

export const ChoiceClear = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="t-meta font-semibold text-text-muted hover:text-danger px-1.5 py-0.5 pointer-coarse:min-h-11 pointer-coarse:px-3 rounded cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
  >
    Clear
  </button>
);

interface OptionsSheetProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  activeCount: number;
  subtitle: ReactNode;
  onReset: () => void;
  canReset: boolean;
  onExport?: () => void;
  showLabel: string;
  triggerLabel?: string;
  /** true: never show the label; 'phone': hide it below `sm`, where the count sits beside the icon. */
  iconOnly?: boolean | 'phone';
  /** No border around the icon below `sm`, for a bar of plain icons. */
  plainOnPhone?: boolean;
  /** Sheet heading; defaults to "Filter and sort". */
  title?: string;
  children: ReactNode;
}

export const OptionsSheet = ({
  isOpen, setIsOpen, activeCount, subtitle, onReset, canReset, onExport, showLabel, triggerLabel, iconOnly = false, plainOnPhone = false, title = 'Filter and sort', children,
}: OptionsSheetProps) => {
  const shownLabel = iconOnly === true ? undefined : triggerLabel;
  const close = () => setIsOpen(false);

  return (
    <>
      <span className="relative inline-flex shrink-0 -m-1 p-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          title={triggerLabel ?? 'Options'}
          aria-label={activeCount > 0 ? `${triggerLabel ?? 'Options'}, ${activeCount} active` : (triggerLabel ?? 'Options')}
          className={`group shrink-0 rounded-xl border transition-colors duration-150 ${shownLabel ? `h-9 pointer-coarse:h-11 gap-1.5 px-3 font-display font-semibold ${iconOnly === 'phone' ? 'max-sm:h-11 max-sm:min-w-11' : ''}` : 'size-11 sm:size-9 pointer-coarse:size-11 p-0'} ${activeCount > 0 ? 'border-primary-500/40 bg-primary-500/10 text-primary-700 hover:bg-primary-500/15 dark:text-primary-300' : 'border-border bg-surface text-text-secondary hover:border-border-hover hover:bg-surface hover:text-text'} ${plainOnPhone ? 'max-sm:border-transparent' : ''}`}
        >
          <ListFilter size={shownLabel ? 16 : 18} strokeWidth={2.25} aria-hidden="true" />
          {shownLabel && <span className={iconOnly === 'phone' ? 'max-sm:hidden' : undefined}>{shownLabel}</span>}
          {shownLabel && activeCount > 0 && (
            <span className="flex min-w-5 items-center justify-center rounded-full bg-primary-600 px-1.5 t-meta font-bold tabular-nums text-white dark:bg-primary-400 dark:text-primary-950"><RollingCount value={activeCount} /></span>
          )}
        </Button>
        {!shownLabel && (
          <CountBadge
            count={activeCount}
            label={`${activeCount} ${activeCount === 1 ? 'option' : 'options'} on`}
            className="pointer-events-none absolute -right-0.5 -top-0.5 h-4 min-w-4"
          />
        )}
      </span>

      <Modal
        open={isOpen}
        onClose={close}
        title={title}
        description={subtitle}
        size="lg"
        draggable
        bodyClassName="gap-5"
        footer={(
          <>
            <Button variant="outline" disabled={!canReset} onClick={onReset}>Clear</Button>
            {onExport && <Button variant="outline" onClick={() => { close(); onExport(); }}><FileDown aria-hidden="true" /> Export</Button>}
            <Button onClick={close}>{showLabel}</Button>
          </>
        )}
      >
        {children}
      </Modal>
    </>
  );
};
