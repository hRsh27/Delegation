import { cn } from '@/lib/utils';

interface ScoreButtonsProps {
  value:       number | null;
  scale:       number;
  interactive: boolean;
  /** What is being scored, for screen readers: "Score photo 2: 3 out of 5". */
  subject:     string;
  onScore:     (value: number) => void;
}

/** Numbered score buttons, 1 to the scale. Each is a full 44px target on touch screens. */
export const ScoreButtons = ({ value, scale, interactive, subject, onScore }: ScoreButtonsProps) => (
  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Score ${subject}`}>
    {Array.from({ length: scale }, (_, i) => i + 1).map((n) => {
      const picked = value === n;
      return (
        <button
          key={n}
          type="button"
          disabled={!interactive}
          onClick={() => onScore(n)}
          aria-pressed={picked}
          aria-label={`Score ${subject}: ${n} out of ${scale}`}
          className={cn(
            'flex size-11 items-center justify-center rounded-lg border t-card font-display font-bold tabular-nums outline-none transition-all duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/50 sm:size-9 pointer-coarse:size-11',
            picked ? 'border-primary-600 bg-primary-600 text-white dark:border-primary-500 dark:bg-primary-500' : 'border-border text-text-secondary',
            interactive ? 'cursor-pointer active:scale-[0.985]' : 'cursor-not-allowed',
            interactive && !picked && 'hover:border-primary-500/50 hover:bg-primary-500/10',
            !interactive && !picked && 'opacity-60',
          )}
        >
          {n}
        </button>
      );
    })}
  </div>
);
