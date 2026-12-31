import type { CSSProperties, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RollingCount } from '../rollingCount';

const BASE =
  'inline-flex h-7 min-w-0 max-w-full items-center gap-1.5 not-last:pr-1.5 t-meta font-display font-semibold leading-tight whitespace-nowrap tabular-nums text-text';

const DEFAULT_TONE = 'bg-primary-600';

export interface IconChipProps {
  icon?: LucideIcon | false;
  label: ReactNode;
  /** Fill of the round icon. Without an icon it colours a small dot, and leaving it out shows no dot. */
  tone?: string;
  toneStyle?: CSSProperties;
  className?: string;
  labelClassName?: string;
  title?: string;
  iconOnlyOnMobile?: boolean;
  children?: ReactNode;
}

/** The app's one badge: a round icon in the tone and normal text. It has no box, so only things you can press look pressable. */
export const IconChip = ({ icon: Icon, label, tone, toneStyle, className, title, labelClassName, iconOnlyOnMobile = false, children }: IconChipProps) => {
  const iconOnly = iconOnlyOnMobile && !!Icon;
  const hasDot = !Icon && !!(tone || toneStyle);
  return (
    <span
      title={title ?? (iconOnly && typeof label === 'string' ? label : undefined)}
      className={cn(
        BASE,
        iconOnly && 'max-sm:size-7 max-sm:justify-center max-sm:gap-0',
        className,
      )}
    >
      {Icon && (
        <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-white', tone ?? DEFAULT_TONE)} style={toneStyle} aria-hidden="true">
          <Icon className="size-3 text-white!" />
        </span>
      )}
      {hasDot && <span className={cn('size-2 shrink-0 rounded-full', tone)} style={toneStyle} aria-hidden="true" />}
      <span className={cn('min-w-0 truncate', iconOnly && 'max-sm:sr-only', labelClassName)}>{typeof label === 'number' ? <RollingCount value={label} /> : label}</span>
      {iconOnly ? <span className="contents max-sm:hidden">{children}</span> : children}
    </span>
  );
};
