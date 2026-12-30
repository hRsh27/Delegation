import type { BoardTone } from './boardTypes';

export const TONE: Record<BoardTone, { icon: string; value: string }> = {
  primary: { icon: 'text-primary-600 dark:text-primary-300', value: 'text-text' },
  danger: { icon: 'text-danger', value: 'text-danger' },
  coral: { icon: 'text-coral-500', value: 'text-text' },
  success: { icon: 'text-success-strong dark:text-success', value: 'text-text' },
};

export const pathOf = (href: string) => href.split('?')[0] ?? href;
