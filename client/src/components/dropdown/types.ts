import type { MenuActionContentProps } from './MenuActionContent';

export interface DropdownAction extends Pick<MenuActionContentProps, 'hint' | 'icon' | 'tone' | 'variant'> {
  label: string;
  to?: string;
  onClick?: () => void;
  separatorBefore?: boolean;
  disabled?: boolean;
  /** Heads the rows from this one on. */
  heading?: string;
}
