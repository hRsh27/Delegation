import { Component, createRef, type ReactNode } from 'react';
import { glideFrom, readPlaces, type Places } from './boardGlide';

interface BoardGlideProps {
  /** What the columns are filled from. Cards glide only when this changes. */
  cards: readonly unknown[];
  className?: string;
  children: ReactNode;
}

/**
 * The row of board columns. When a card changes place it glides there and its neighbours close or open the gap.
 * A class, because only `getSnapshotBeforeUpdate` can see where the cards were just before React moves them.
 */
export class BoardGlide extends Component<BoardGlideProps> {
  private readonly board = createRef<HTMLDivElement>();

  getSnapshotBeforeUpdate(prev: BoardGlideProps): Places | null {
    const board = this.board.current;
    if (!board || prev.cards === this.props.cards || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    return readPlaces(board);
  }

  componentDidUpdate(_prev: BoardGlideProps, _state: unknown, before: Places | null) {
    if (before && this.board.current) glideFrom(before, this.board.current);
  }

  render() {
    return <div ref={this.board} className={this.props.className}>{this.props.children}</div>;
  }
}
