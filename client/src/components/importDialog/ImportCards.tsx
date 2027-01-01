import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ImportCheck } from './ImportCheck';
import { CARD_CLASS } from '@/components/card';

export interface ImportColumn<T> {
  key: string;
  label: string;
  /** Takes two places in a card. */
  wide?: boolean;
  className?: string;
  render: (row: T) => ReactNode;
}

export interface ImportRowsProps<T> {
  label: string;
  columns: readonly ImportColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string | number;
  rowName: (row: T) => string;
  isPicked: (row: T) => boolean;
  canPick?: (row: T) => boolean;
  onPick: (row: T, picked: boolean) => void;
  details?: (row: T) => ReactNode;
}

/** A card per row, with every field in view: two across on phones, four from `lg` up. */
export const ImportCards = <T,>({ label, columns, rows, rowKey, rowName, isPicked, canPick = () => true, onPick, details }: ImportRowsProps<T>) => (
  <ul aria-label={label} className="flex flex-col gap-2">
    {rows.map((row) => {
      const picked = isPicked(row);
      return (
        <li key={rowKey(row)} className={cn(CARD_CLASS, 'flex flex-col gap-2 p-3')}>
          <label className="flex h-8 w-fit cursor-pointer items-center gap-2 pointer-coarse:h-11 has-disabled:cursor-not-allowed">
            <ImportCheck checked={picked} disabled={!canPick(row)} onChange={(next) => onPick(row, next)} label={`Add ${rowName(row)}`} />
            <span className="t-meta font-display font-semibold text-text-secondary">{picked ? 'Will be added' : 'Left out'}</span>
          </label>
          <div className={cn('grid grid-cols-2 gap-3 transition-opacity duration-200 lg:grid-cols-4', !picked && 'opacity-50')}>
            {columns.map((c) => (
              <div key={c.key} className={cn('flex min-w-0 flex-col gap-1 t-meta text-text-secondary', c.wide && 'col-span-2', c.className)}>
                <span className="t-meta font-display font-semibold text-text-muted" aria-hidden="true">{c.label}</span>
                {c.render(row)}
              </div>
            ))}
          </div>
          {details?.(row)}
        </li>
      );
    })}
  </ul>
);
