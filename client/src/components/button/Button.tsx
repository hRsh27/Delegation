import { useEffect, useState, type ButtonHTMLAttributes } from 'react';
import { Check } from 'lucide-react';
import { Loader } from '../loaders/Loader';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  /** Whether the last press worked, such as a mutation's `isSuccess`. Shows a tick for a moment each time it turns true. */
  isSuccess?: boolean;
}

const variantMap: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-surface-active text-text border border-transparent hover:bg-primary-900 hover:text-white focus-visible:ring-primary-500',
  secondary:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface-hover hover:border-border hover:text-text focus-visible:ring-primary-500',
  outline:
    'bg-transparent text-text-secondary border border-border hover:border-border-hover hover:bg-surface-hover focus-visible:ring-primary-500',
  ghost:
    'bg-transparent text-text-muted border border-transparent hover:bg-surface-hover hover:text-text focus-visible:ring-primary-500',
  success:
    'bg-success-strong text-white border border-transparent hover:bg-success-strong/90 focus-visible:ring-success',
  danger:
    'bg-alert text-white border border-transparent hover:bg-alert/90 active:bg-alert/80 focus-visible:ring-alert',
};

const PRIMARY_CLASS =
  'bg-primary-800 text-white hover:bg-primary-900 dark:bg-primary-500 dark:hover:bg-primary-400 disabled:bg-surface-active dark:disabled:bg-surface-active disabled:text-text';
const hasOwnBackground = (className: unknown) =>
  typeof className === 'string' && /(^|\s)(bg-|from-)/.test(className);

const sizeMap: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 pointer-coarse:h-11 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-10 pointer-coarse:h-11 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-6 text-base gap-2 rounded-lg',
};

const TICK_MS = 1200;

/** True for a moment after `isSuccess` turns true. */
const useTick = (isSuccess: boolean): boolean => {
  const [seen, setSeen] = useState(isSuccess);
  const [ticked, setTicked] = useState(false);
  if (seen !== isSuccess) {
    setSeen(isSuccess);
    setTicked(isSuccess);
  }
  useEffect(() => {
    if (!ticked) return;
    const timer = setTimeout(() => setTicked(false), TICK_MS);
    return () => clearTimeout(timer);
  }, [ticked]);
  return ticked;
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isSuccess = false,
  disabled,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;
  const ticked = useTick(isSuccess) && !isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-busy={isLoading}
      className={cn(
        'inline-flex items-center justify-center font-semibold whitespace-nowrap',
        '[&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4',
        'transition-[color,background-color,border-color,opacity,scale] duration-150 ease-out cursor-pointer select-none',
        'active:scale-[0.985]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:opacity-60 disabled:cursor-not-allowed disabled:pointer-events-none disabled:active:scale-100',
        sizeMap[size],
        variantMap[variant],
        variant === 'primary' && !hasOwnBackground(className) && PRIMARY_CLASS,
        className
      )}
      {...props}
    >
      {isLoading && (
        <Loader
          size={size === 'lg' ? 'md' : 'sm'}
          variant={variant === 'danger' || variant === 'success' ? 'white' : 'slate'}
        />
      )}
      {ticked && <Check className="tick-in" aria-hidden="true" />}
      <span className={cn('inline-flex items-center gap-inherit', isLoading && 'opacity-90', ticked && '[&>svg]:hidden')}>
        {children}
      </span>
    </button>
  );
}
