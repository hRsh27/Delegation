import { useMemo, type ReactNode } from 'react';
import { m } from 'framer-motion';
import { BoardMovesContext } from './boardMoves';
import { boardRowClass } from './boardRow';

interface BoardRowProps {
  scope: string;
  columns: number;
  children: ReactNode;
}

/** The columns of a board whose cards (`BoardCardSlot`) glide from one column to the next. */
export const BoardRow = ({ scope, columns, children }: BoardRowProps) => {
  const moves = useMemo(() => ({ scope, columnOf: new Map<string, string>() }), [scope]);
  return (
    <BoardMovesContext value={moves}>
      <m.div layoutScroll className={boardRowClass(columns)}>{children}</m.div>
    </BoardMovesContext>
  );
};
