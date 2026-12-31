import { useState } from 'react';

interface RollingCountProps {
  value: number;
  /** Anything above it reads "99+". */
  max?: number;
}

/** A small count, as in a badge. A new number rolls in as the old one rolls out: up when it grew, down when it shrank. */
export const RollingCount = ({ value, max = Infinity }: RollingCountProps) => {
  const text = value > max ? `${max}+` : String(value);
  const [roll, setRoll] = useState<{ value: number; text: string; leaving: string | null; grew: boolean }>({ value, text, leaving: null, grew: true });
  if (roll.value !== value || roll.text !== text) setRoll({ value, text, leaving: roll.text === text ? null : roll.text, grew: value > roll.value });

  return (
    <span data-roll={roll.leaving === null ? undefined : roll.grew ? 'up' : 'down'} className="rolling-count">
      {roll.leaving !== null && (
        <span key={`${roll.leaving}-out`} className="rolling-count-out" aria-hidden="true" onAnimationEnd={() => setRoll((now) => ({ ...now, leaving: null }))}>{roll.leaving}</span>
      )}
      <span key={text} className="rolling-count-in">{text}</span>
    </span>
  );
};
