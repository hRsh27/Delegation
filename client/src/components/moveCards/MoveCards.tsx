import { useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DROP_ANIMATION, LIFTED } from '../../lib/dragLift';
import { haptic } from '../../lib/haptics';
import { copyLiveState, lifelessCopy } from '../../lib/useExitGhost';
import { cn } from '@/lib/utils';

interface MoveCardsProps<T extends string> {
  /** In the order they show. `useSavedOrder` keeps it. */
  cards: readonly { id: T; node: ReactNode; className?: string }[];
  /** A card was dropped on the place of another. */
  onMove: (id: T, over: T) => void;
  /** A card was held and let go where it was. */
  onHold?: (id: T) => void;
  /** The cards sit in columns, not one under another. */
  grid?: boolean;
  /** The space between the cards, and the columns of a grid. */
  className?: string;
}

/** Long enough that a scroll or a tap never picks a card up. */
const HOLD = { activationConstraint: { delay: 350, tolerance: 8 } };
/** Less than this and the card was only held, not carried. */
const CARRIED_PX = 10;
const ROOM = { duration: 400, easing: 'cubic-bezier(0.3, 1.1, 0.5, 1)' };
const CARD = 'rounded-2xl';
const TILT_DEG = 6;
/** How far the ends of a tilted card may rise and sink: a card across a wide screen tilts less, or it would cover the page. */
const SWAY_PX = 60;
const tiltFor = (width: number) => Math.min(TILT_DEG, (Math.asin(Math.min(1, SWAY_PX / width)) * 180) / Math.PI);

const MoveCard = ({ id, className, children }: { id: string; className?: string; children: ReactNode }) => {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id, transition: ROOM });
  // A popup opened from the card is outside it on the page, but its presses still bubble up here.
  const pressOnCard = (e: SyntheticEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.target as Node)) return;
    listeners?.[e.type === 'touchstart' ? 'onTouchStart' : 'onMouseDown']?.(e);
  };
  return (
    <div
      ref={setNodeRef}
      data-move-card={id}
      onTouchStart={pressOnCard}
      onMouseDown={pressOnCard}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(CARD, 'relative min-w-0 [-webkit-touch-callout:none] pointer-coarse:select-none', className)}
    >
      {isDragging && <span aria-hidden="true" className="absolute inset-0 rounded-2xl border border-border bg-surface-hover" />}
      <div className={cn('h-full', isDragging && 'invisible')}>{children}</div>
    </div>
  );
};

/** The cards of a dashboard. A card can hold smaller ones of its own: the one under the finger is lifted. Press and hold one to lift it, then drop it where it should go. */
export const MoveCards = <T extends string>({ cards, onMove, onHold, grid = false, className }: MoveCardsProps<T>) => {
  const sensors = useSensors(useSensor(MouseSensor, HOLD), useSensor(TouchSensor, HOLD));
  const [copy, setCopy] = useState<HTMLElement | null>(null);
  const list = useRef<HTMLDivElement>(null);

  const lift = ({ active }: DragStartEvent) => {
    haptic('tap');
    // The card in hand is a picture of the real one, so nothing in it loads or starts over.
    const card = list.current?.querySelector<HTMLElement>(`[data-move-card="${active.id}"]`);
    if (!card) return;
    const picture = lifelessCopy(card);
    copyLiveState(card, picture);
    picture.removeAttribute('data-move-card');
    picture.removeAttribute('style');
    picture.dataset.tilt = `${tiltFor(card.offsetWidth).toFixed(1)}deg`;
    setCopy(picture);
  };

  const drop = ({ active, over, delta }: DragEndEvent) => {
    setCopy(null);
    const id = active.id as T;
    if (over && over.id !== active.id) onMove(id, over.id as T);
    else if (Math.hypot(delta.x, delta.y) < CARRIED_PX) onHold?.(id);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={lift} onDragEnd={drop} onDragCancel={() => setCopy(null)}>
      <SortableContext items={cards.map(({ id }) => id)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        <div ref={list} className={cn(grid ? 'grid' : 'flex flex-col', 'empty:hidden', className)}>
          {cards.map(({ id, node, className: place }) => <MoveCard key={id} id={id} className={place}>{node}</MoveCard>)}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {copy && <Picture node={copy} />}
      </DragOverlay>
    </DndContext>
  );
};

/** A little smaller than on the page, so a card as wide as the phone stays on the screen while it is tilted. */
const Picture = ({ node }: { node: HTMLElement }) => (
  <div>
    <div
      ref={(holder) => { holder?.replaceChildren(node); }}
      className={cn(LIFTED, CARD, 'bg-background [--lift-scale:0.94]')}
      style={{ '--lift-tilt': node.dataset.tilt } as CSSProperties}
    />
  </div>
);
