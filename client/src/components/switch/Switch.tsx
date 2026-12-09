import { cn } from '@/lib/utils';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

// A pill track with a crisp thumb. The thumb travels 20px: track 44px, 2px padding each side, 20px thumb.
// No will-change on the thumb: it makes the browser rasterise it as a layer, which blurs it while it moves.
export const Switch = ({ checked, onChange, id, disabled, className, 'aria-label': ariaLabel }: SwitchProps) => (
  <button
    type="button"
    id={id}
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      // The ::after widens the tap area to 44px tall without changing the layout.
      'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 ring-1 ring-inset transition-colors duration-200 ease-out outline-none after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[\'\'] focus-visible:ring-2 focus-visible:ring-primary-500/50 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
      checked ? 'bg-success-strong ring-success-strong hover:bg-success-strong/90' : 'bg-text-light/45 ring-text-light/20 hover:bg-text-light/60',
      className,
    )}
  >
    <span
      aria-hidden
      className={cn(
        'inline-block size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] ring-1 ring-black/5 transition-transform duration-150 ease-out motion-reduce:transition-none',
        checked ? 'translate-x-5' : 'translate-x-0',
      )}
    />
  </button>
);
