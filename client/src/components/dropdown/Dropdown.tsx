import { Fragment, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { MENU_ROW, MenuActionContent } from './MenuActionContent';
import { MenuSheet } from './MenuSheet';
import type { DropdownAction } from './types';
import { PICKER_SHEET_QUERY } from '../dateTime/calendarCore';
import { useMediaQuery } from '../../lib/useMediaQuery';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '../ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface DropdownProps {
  trigger: ReactNode;
  items: DropdownAction[];
  align?: 'start' | 'center' | 'end';
  title?: string;
  /** Under the title of the phone sheet. */
  subtitle?: string;
}

/** A short list of actions: a menu beside its button, or floating blocks at the bottom of a phone. */
export const Dropdown = ({ trigger, items, align = 'end', title = 'Actions', subtitle }: DropdownProps) => {
  const asSheet = useMediaQuery(PICKER_SHEET_QUERY);
  const [open, setOpen] = useState(false);

  if (asSheet) return <MenuSheet open={open} onOpenChange={setOpen} trigger={trigger} items={items} title={title} subtitle={subtitle} />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className="focus:outline-none">{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} className={items.some((item) => item.hint) ? 'w-72' : 'w-60'}>
        {items.map((item, index) => {
          const content = <MenuActionContent label={item.label} hint={item.hint} icon={item.icon} tone={item.tone} variant={item.variant} />;
          return (
            <Fragment key={`${item.label}-${index}`}>
              {item.heading && <DropdownMenuLabel className={cn('px-4 pt-2.5 pb-1 text-sm font-medium text-text-muted', index > 0 && 'border-t border-border/50')}>{item.heading}</DropdownMenuLabel>}
              <DropdownMenuItem disabled={item.disabled} asChild={!!item.to} onClick={item.onClick} variant={item.variant} className={cn(MENU_ROW, index > 0 && !item.heading && 'border-t border-border/50')}>
                {item.to ? <NavLink to={item.to}>{content}</NavLink> : content}
              </DropdownMenuItem>
            </Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
