import type { ReactNode } from 'react';
import { Plus, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Dropdown, SearchField, type DropdownAction } from '../../components';
import { CountBadge } from '../../components/countBadge';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PHONE_ICON_BUTTON_CLASS } from '../tasks/phone/phoneClasses';
import { PhoneTabBar } from '../tasks/phone/PhoneTabBar';
import { UnderlineTabs, type PageTabsProps } from './UnderlineTabs';

interface WorkToolbarProps<S extends string> {
  scope?: PageTabsProps<S>;
  /** Sits before the tools, such as a month to step through. */
  lead?: ReactNode;
  search?: { value: string; onChange: (value: string) => void; label: string; placeholder: string };
  actions?: ReactNode;
  /** Sits before the search on a wide screen. */
  before?: ReactNode;
  /** The page's one solid button. A phone has the round button instead. */
  primary?: { label: string; icon?: LucideIcon; onClick?: () => void; disabled?: boolean; menu?: DropdownAction[] };
}

/** The white line at the top of a `WorkPage`. */
export const WorkToolbar = <S extends string>({ scope, lead, search, before, actions, primary }: WorkToolbarProps<S>) => {
  const isPhone = useIsPhone();
  if (isPhone && !lead) return <PhoneTabBar scope={scope} search={search} actions={actions} />;
  const PrimaryIcon = primary?.icon ?? Plus;
  const primaryButton = primary && !isPhone && (
    <Button size="sm" disabled={primary.disabled} onClick={primary.onClick} className="shrink-0 font-display">
      <PrimaryIcon aria-hidden="true" />
      {primary.label}
    </Button>
  );
  return (
    <div className="relative flex min-h-12 items-center gap-2 before:absolute before:inset-y-0 before:-inset-x-[100vmax] before:-z-10 before:border-b before:border-border/60 before:bg-surface before:content-[''] sm:min-h-15">
      {scope && <UnderlineTabs {...scope} />}
      {lead}
      <div className="ml-auto flex min-w-0 items-center gap-2 py-2">
        {before}
        {search && <SearchField {...search} className="sm:w-56" />}
        {actions}
        {primaryButton && (primary?.menu ? <Dropdown align="end" title={primary.label} items={primary.menu} trigger={primaryButton} /> : primaryButton)}
      </div>
    </div>
  );
};

interface ToolbarButtonProps {
  label: string;
  icon: LucideIcon;
  /** Shown in words on a wide screen. */
  text?: string;
  /** How many filters are on. */
  count?: number;
  onClick: () => void;
}

export const ToolbarButton = ({ label, icon: Icon, text, count = 0, onClick }: ToolbarButtonProps) => (
  <button
    type="button"
    aria-label={count ? `${label}, ${count} on` : label}
    title={text ? undefined : label}
    onClick={onClick}
    className={cn(
      PHONE_ICON_BUTTON_CLASS,
      'relative sm:size-9 sm:rounded-full sm:border sm:border-border sm:hover:border-border-hover sm:hover:bg-surface-hover sm:pointer-coarse:size-11',
      text && 'sm:w-auto sm:gap-1.5 sm:px-3 sm:text-sm sm:font-display sm:font-semibold sm:pointer-coarse:w-auto',
    )}
  >
    <Icon size={18} aria-hidden="true" className="sm:size-4" />
    {text && <span className="max-sm:sr-only">{text}</span>}
    <CountBadge count={count} className="pointer-events-none absolute top-0.5 right-0.5 h-4 min-w-4 sm:-top-1.5 sm:-right-1.5" />
  </button>
);
