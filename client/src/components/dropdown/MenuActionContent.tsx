import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MenuActionContentProps {
  label: ReactNode;
  /** One short line under the label: what it does. */
  hint?: string;
  icon?: LucideIcon;
  /** Solid fill for a round icon, for choices with a colour of their own such as a status. Without it the icon is plain. */
  tone?: string;
  variant?: 'default' | 'destructive';
  /** Phone sheets have room for a larger icon. */
  size?: 'menu' | 'sheet';
}

const ICON_SIZE = { menu: 'size-4', sheet: 'size-5' } as const;
const TONE_SIZE = { menu: 'size-7', sheet: 'size-9' } as const;

/** The inside of every action row, in menus and phone sheets alike: an icon, what it is, what it does. */
export const MenuActionContent = ({ label, hint, icon: Icon, tone, variant = 'default', size = 'menu' }: MenuActionContentProps) => {
  const danger = variant === 'destructive';
  return (
    <>
      {Icon && (tone ? (
        <span className={cn('flex shrink-0 items-center justify-center rounded-full [&>svg]:text-white!', TONE_SIZE[size], tone)} aria-hidden>
          <Icon className="size-4" />
        </span>
      ) : (
        <Icon className={cn('shrink-0', ICON_SIZE[size], danger ? 'text-danger!' : 'text-text-secondary!')} aria-hidden />
      ))}
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className={cn('break-words', size === 'menu' ? 'text-sm font-medium' : 'text-base', danger ? 'text-danger' : 'text-text')}>{label}</span>
        {hint && <span className="t-meta font-normal text-text-muted">{hint}</span>}
      </span>
    </>
  );
};

export const MENU_ROW = 'min-h-9 px-2.5 py-1.5';

export const SHEET_ROW =
  'flex min-h-13 w-full cursor-pointer items-center gap-3 py-2 pr-5 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 [-webkit-tap-highlight-color:transparent]';
