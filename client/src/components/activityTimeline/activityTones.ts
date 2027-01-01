import { CARD_CLASS } from '@/components/card';

export const TONE = {
  primary: 'bg-primary-600',
  success: 'bg-success-strong',
  info: 'bg-info',
  warning: 'bg-alert',
  danger: 'bg-alert',
  coral: 'bg-coral-600',
  muted: 'bg-text-muted',
} as const;

export type ActivityTone = keyof typeof TONE;

export const NODE_CLASS = 'absolute -left-11 top-2 z-10 flex size-8 items-center justify-center rounded-full text-white ring-4 ring-background';

export const ENTRY_CLASS = `${CARD_CLASS} flex flex-col gap-2 px-3.5 py-2.5`;

export const HEADING_TILE_CLASS = 'flex size-8 items-center justify-center rounded-lg text-white ' + TONE.primary;
