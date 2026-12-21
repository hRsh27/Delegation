import { cn } from '@/lib/utils';
import { ANSWER_BASE, ANSWER_SCORE } from './answerButton';

interface ScoreButtonsProps {
  value:       number | null;
  scale:       number;
  interactive: boolean;
  /** What is being scored, for screen readers: "Score Window display: 3 out of 5". */
  subject:     string;
  onScore:     (value: number) => void;
}

/** Numbered score buttons, 1 to the scale, in the same look as a Yes/No answer. Five to a row. */
export const ScoreButtons = ({ value, scale, interactive, subject, onScore }: ScoreButtonsProps) => (
  <div className="grid min-w-0 flex-1 grid-cols-5 gap-1.5 sm:max-w-lg sm:gap-2" role="group" aria-label={`Score: ${subject}`}>
    {Array.from({ length: scale }, (_, i) => i + 1).map((n) => {
      const picked = value === n;
      return (
        <button
          key={n}
          type="button"
          disabled={!interactive}
          onClick={() => onScore(n)}
          aria-pressed={picked}
          aria-label={`Score ${n} out of ${scale}: ${subject}`}
          className={cn(
            ANSWER_BASE,
            'tabular-nums',
            picked ? ANSWER_SCORE.saved : ANSWER_SCORE.idle,
            interactive ? 'cursor-pointer' : cn('cursor-not-allowed', !picked && 'opacity-50'),
          )}
        >
          {n}
        </button>
      );
    })}
  </div>
);
