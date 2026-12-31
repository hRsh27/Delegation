import { Fragment, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { MENU_ROW, MenuActionContent, SHEET_ROW, type MenuActionContentProps } from './MenuActionContent';
import { PickerShell } from '../dateTime/PickerShell';
import { PICKER_SHEET_QUERY } from '../dateTime/calendarCore';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { haptic } from '../../lib/haptics';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';

export interface DropdownAction extends Pick<MenuActionContentProps, 'hint' | 'icon' | 'tone' | 'variant'> {
  label: string;
  to?: string;
  onClick?: () => void;
  separatorBefore?: boolean;
  disabled?: boolean;
  /** Heads the rows from this one on. */
  heading?: string;
}

interface DropdownProps {
  trigger: ReactNode;
  items: DropdownAction[];
  align?: 'start' | 'center' | 'end';
  title?: string;
  /** On a phone: the quiet sheet, with rows split by hairlines. */
  plain?: boolean;
  /** Under the title of a plain sheet. */
  subtitle?: string;
}

const ActionContent = ({ item: { label, hint, icon, tone, variant }, size }: { item: DropdownAction; size: MenuActionContentProps['size'] }) => (
  <MenuActionContent label={label} hint={hint} icon={icon} tone={tone} variant={variant} size={size} />
);

const PLAIN_ROW =
  'flex min-h-13 w-full cursor-pointer items-center gap-3 border-b border-border/50 py-2 pr-4 text-left text-base outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 [-webkit-tap-highlight-color:transparent]';

const SheetRow = ({ item, plain, onDone }: { item: DropdownAction; plain: boolean; onDone: () => void }) => {
  const rowClass = cn(SHEET_ROW, item.variant === 'destructive' && 'active:bg-danger/10');
  const run = () => {
    haptic('tap');
    onDone();
    item.onClick?.();
  };
  const content = <ActionContent item={item} size="sheet" />;
  if (plain) {
    const { icon: Icon, tone, hint, label, variant } = item;
    return (
      <button type="button" onClick={run} disabled={item.disabled} className={cn(PLAIN_ROW, variant === 'destructive' ? 'text-danger' : 'text-text')}>
        {Icon && (tone
          ? <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full text-white', tone)} aria-hidden="true"><Icon className="size-4.5" /></span>
          : <Icon className={cn('size-5 shrink-0', variant !== 'destructive' && 'text-text-secondary')} aria-hidden="true" />)}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="break-words">{label}</span>
          {hint && <span className="t-meta text-text-muted">{hint}</span>}
        </span>
      </button>
    );
  }
  return item.to
    ? <NavLink to={item.to} onClick={run} className={rowClass}>{content}</NavLink>
    : <button type="button" onClick={run} disabled={item.disabled} className={rowClass}>{content}</button>;
};

/** A short list of actions: a menu beside its button, or a bottom sheet on phones. */
export const Dropdown = ({ trigger, items, align = 'end', title = 'Actions', plain = false, subtitle }: DropdownProps) => {
  const asSheet = useMediaQuery(PICKER_SHEET_QUERY);
  const [open, setOpen] = useState(false);

  if (asSheet) {
    return (
      <PickerShell bare open={open} onOpenChange={setOpen} trigger={trigger} title={title} plain={plain} subtitle={subtitle}>
        <ul className={plain ? '-mr-4 flex flex-col [&>li:last-child>button]:border-b-0' : 'flex flex-col gap-0.5'}>
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`} className={cn(!plain && item.separatorBefore && 'mt-1.5 border-t border-border/60 pt-1.5')}>
              {item.heading && <p className={cn('px-2 pb-1 t-meta font-display font-semibold text-text-muted', index > 0 && 'pt-1.5')}>{item.heading}</p>}
              <SheetRow item={item} plain={plain} onDone={() => setOpen(false)} />
            </li>
          ))}
        </ul>
      </PickerShell>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className="focus:outline-none">{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} className={items.some((item) => item.hint) ? 'w-72' : 'w-56'}>
        {items.map((item, index) => {
          const content = <ActionContent item={item} size="menu" />;
          return (
            <Fragment key={`${item.label}-${index}`}>
              {item.separatorBefore && <DropdownMenuSeparator className="bg-border/60" />}
              {item.heading && <DropdownMenuLabel className="px-2 pb-1 t-meta font-display font-semibold text-text-muted">{item.heading}</DropdownMenuLabel>}
              <DropdownMenuItem disabled={item.disabled} asChild={!!item.to} onClick={item.onClick} variant={item.variant} className={MENU_ROW}>
                {item.to ? <NavLink to={item.to}>{content}</NavLink> : content}
              </DropdownMenuItem>
            </Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
