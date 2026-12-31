import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { m } from 'framer-motion';
import { useLayoutAnimations } from '../../lib/useLayoutAnimations';
import { BoardMovesContext } from './boardMoves';

interface BoardCardSlotProps {
  cardId: string;
  columnKey: string;
  /** The cards of the column: positions are measured only when this changes. */
  order: unknown;
  children: ReactNode;
}

/** Long enough for the popup that asked for the move to fade first. */
const WAIT_MS = 120;
const GLIDE = { type: 'spring', stiffness: 260, damping: 28, mass: 0.9, delay: WAIT_MS / 1000 } as const;
const TILT: Keyframe[] = [{ transform: 'none' }, { transform: 'rotate(3deg) scale(1.03)', offset: 0.35 }, { transform: 'none' }];

/** A card that tilts and glides when it changes column, while its neighbours make room. Phones show no boards, so it is off there. */
export const BoardCardSlot = ({ cardId, columnKey, order, children }: BoardCardSlotProps) => {
  const moves = useContext(BoardMovesContext);
  const glides = useLayoutAnimations();
  const card = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!moves) return;
    const from = moves.columnOf.get(cardId);
    moves.columnOf.set(cardId, columnKey);
    const node = card.current;
    if (!node || !glides || !from || from === columnKey) return;
    // The card and its column rise above their neighbours for as long as this is set.
    node.dataset.moving = '';
    const motion = node.animate(TILT, { duration: 560, delay: WAIT_MS, easing: 'ease-in-out' });
    motion.onfinish = () => { delete node.dataset.moving; };
  }, [moves, cardId, columnKey, glides]);

  const body = <div ref={card}>{children}</div>;
  if (!moves || !glides) return body;
  return (
    <m.div layout="position" layoutId={`${moves.scope}-${cardId}`} layoutDependency={order} transition={GLIDE} className="has-data-moving:relative has-data-moving:z-10">
      {body}
    </m.div>
  );
};
