import { createContext } from 'react';

export interface BoardMoves {
  /** Keeps two boards, or two groupings of one board, from trading cards. */
  scope: string;
  /** The column each card was last seen in. */
  columnOf: Map<string, string>;
}

export const BoardMovesContext = createContext<BoardMoves | null>(null);
