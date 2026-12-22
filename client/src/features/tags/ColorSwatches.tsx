import { useRef, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LABEL_COLORS } from '../../lib/labelColors';

const KEY_STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

interface ColorSwatchesProps {
  value: string;
  onPick: (key: string) => void;
  label: string;
}

/** The label colours as one radio group, six to a row so both rows line up. Arrow keys move the choice. */
export const ColorSwatches = ({ value, onPick, label }: ColorSwatchesProps) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const step = KEY_STEP[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (index + step + LABEL_COLORS.length) % LABEL_COLORS.length;
    onPick(LABEL_COLORS[next].key);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-6 justify-items-center gap-1">
      {LABEL_COLORS.map((c, i) => {
        const active = c.key === value;
        return (
          <button
            key={c.key}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={c.name}
            title={c.name}
            tabIndex={active ? 0 : -1}
            onClick={() => onPick(c.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className="group flex size-9 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 pointer-coarse:size-11 [-webkit-tap-highlight-color:transparent]"
          >
            <span
              className={cn(
                'flex size-7 items-center justify-center rounded-full text-white transition-transform duration-150 ease-out group-active:scale-95 motion-reduce:transition-none',
                c.dot,
                active && 'ring-2 ring-primary-600 ring-offset-2 ring-offset-surface dark:ring-primary-300',
              )}
            >
              {active && <Check size={16} aria-hidden />}
            </span>
          </button>
        );
      })}
    </div>
  );
};
