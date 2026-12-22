import { cn } from '@/lib/utils';
import type { SectionKey } from './schema';
import type { StatusTile } from './statusTiles';

const COLS: Readonly<Record<number, string>> = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' };

const toneOf = (tile: StatusTile) => {
  if (tile.alert) return { box: 'bg-danger text-white', text: 'text-danger' };
  if (tile.on) return { box: 'bg-success text-white', text: 'text-success' };
  return { box: 'bg-surface-hover text-text-muted', text: 'text-text-muted' };
};

/** Saved settings at a glance. Each tile opens the section that changes it. */
export const SettingsStatus = ({ tiles, onOpen }: { tiles: StatusTile[]; onOpen: (section: SectionKey) => void }) => (
  <div role="list" aria-label="Settings at a glance" className={cn('grid grid-cols-2 gap-2 sm:gap-3', COLS[tiles.length])}>
    {tiles.map((tile) => {
      const tone = toneOf(tile);
      const Icon = tile.icon;
      return (
        <div key={tile.key} role="listitem" className="min-w-0">
          <button
            type="button"
            onClick={() => onOpen(tile.section)}
            aria-label={`${tile.label}: ${tile.state}. Open its settings`}
            className="flex h-full min-h-14 w-full cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-surface p-2 text-left outline-none transition-[border-color,background-color] duration-150 ease-out hover:border-border-hover active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:gap-3 sm:p-3"
          >
            <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-9', tone.box)}>
              <Icon size={16} strokeWidth={2.25} />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="line-clamp-2 t-meta font-display font-semibold leading-tight text-text-secondary">{tile.label}</span>
              <span className={cn('t-card font-display font-bold leading-tight', tone.text)}>{tile.state}</span>
            </span>
          </button>
        </div>
      );
    })}
  </div>
);
