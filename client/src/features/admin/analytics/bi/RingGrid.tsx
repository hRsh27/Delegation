import { useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import type { ExplorerRow } from '../../../../api/scores';
import { formatPct, roundPct } from '../../../../lib/percent';
import { getInitials } from '../../../../lib/getInitials';
import { drillTargets, type DrillTarget } from '../../../scores/scoresDisplay';
import { deltaOf, rowDue, rowValue, type BiMeasure, type BiModule } from './biMetrics';
import { DeltaChip } from './DeltaChip';
import { ScoreRing } from './ScoreRing';
import { nextFocusIndex } from './keyStep';

const rowKey = (row: ExplorerRow) => `${row.kind}:${row.id}`;

interface RingGridProps {
  rows: ExplorerRow[];
  module: BiModule;
  measure: BiMeasure;
  onOpen: (row: ExplorerRow) => void;
  onIntent?: (row: ExplorerRow, view: DrillTarget['view']) => void;
  previous?: ReadonlyMap<string, number | null>;
}

export const RingGrid = ({ rows, module, measure, onOpen, onIntent, previous }: RingGridProps) => {
  const listRef = useRef<HTMLUListElement>(null);

  const move = (e: KeyboardEvent<HTMLUListElement>) => {
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('[data-ring]') ?? []);
    const at = buttons.findIndex((b) => b === document.activeElement);
    if (at === -1) return;
    const columns = Math.max(1, Math.round((listRef.current?.clientWidth ?? 1) / (buttons[0]?.offsetWidth ?? 1)));
    const next = nextFocusIndex(e.key, at, buttons.length, { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns });
    if (next === undefined) return;
    e.preventDefault();
    buttons[next]?.focus();
  };

  return (
    <div className="flex flex-col gap-3">
      <ul ref={listRef} onKeyDown={move} aria-label="Scores, one ring per row" className="grid grid-cols-2 gap-1 min-[560px]:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {rows.map((row) => {
          const key = rowKey(row);
          const value = rowValue(row, module, measure);
          const targets = drillTargets(row);
          const delta = deltaOf(value, previous ? previous.get(row.id) ?? null : null);
          const isPerson = row.kind === 'person' || row.kind === 'unassigned';
          const due = rowDue(row, module);
          return (
            <li key={key}>
              <button
                type="button"
                data-ring
                aria-haspopup="dialog"
                aria-label={`${row.name}: ${roundPct(value) === null ? 'nothing due' : formatPct(value)}. Open the details.`}
                onClick={() => onOpen(row)}
                onPointerEnter={() => targets[0] && onIntent?.(row, targets[0].view)}
                onFocus={() => targets[0] && onIntent?.(row, targets[0].view)}
                className={cn(
                  // Open cells: the ring is the shape, so no box around each one; a border shows only on hover.
                  'flex min-h-40 w-full flex-col items-center justify-start gap-2 rounded-xl border border-transparent px-2 py-3 text-center outline-none transition-[border-color,transform,scale] duration-150 ease-out cursor-pointer active:scale-[0.985]',
                  'focus-visible:ring-2 focus-visible:ring-primary-500/50',
                  'pointer-fine:hover:border-border-hover',
                )}
              >
                <ScoreRing value={value} size={76} stroke={8} label={row.name} />
                <span className="flex min-w-0 max-w-full items-center gap-1.5">
                  {isPerson && (
                    <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-500/10 t-meta font-display font-bold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">{getInitials(row.name)}</span>
                  )}
                  <span className="line-clamp-2 t-card font-display font-bold leading-snug text-text">{row.name}</span>
                </span>
                <span className="t-meta font-medium text-text-muted">{due === 0 ? 'Nothing due' : `${due} due`}</span>
                <DeltaChip delta={delta} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
