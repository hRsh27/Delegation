import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { backMemory } from '../../../lib/backMemory';
import { useBackSlot } from '../../../lib/useKeptOnBack';
import { findDayCell } from './dayCell';

type OpenDay = { row: string; date: string };

type Selection = OpenDay & {
  /** The cell that was pressed. The popup stays beside it while the arrows walk through the days, so they never slide out from under the pointer. */
  anchor: HTMLElement;
  /** The cell being shown now. Focus goes back to it. */
  cell: HTMLElement;
  open: boolean;
};

/**
 * Which cell of a grid is open. The last one is kept after closing, so the popup keeps its content while it fades out.
 * When Back returns to the page, the day that was open is open again: as soon as its row is there, so pass the `rows` that
 * come after the grid itself.
 */
export const useDayPopup = (gridRef: RefObject<HTMLElement | null>, rows: unknown) => {
  const slot = useBackSlot('open-day');
  const [selection, setSelection] = useState<Selection | null>(null);
  const reopen = useRef(backMemory.get<OpenDay | null>(slot) ?? null);
  const arrivedAt = useRef(slot);

  useEffect(() => {
    // Another period or filter since: the day left behind no longer applies.
    if (arrivedAt.current !== slot) reopen.current = null;
    if (!reopen.current) return;
    const { row, date } = reopen.current;
    const el = findDayCell(gridRef.current, `${row}|${date}`);
    if (!el) return;
    reopen.current = null;
    setSelection({ row, date, anchor: el, cell: el, open: true });
  }, [gridRef, slot, rows]);

  const openRow = selection?.open ? selection.row : null;
  const openDate = selection?.open ? selection.date : null;
  useEffect(() => {
    if (!reopen.current) backMemory.set(slot, openRow !== null && openDate !== null ? { row: openRow, date: openDate } : null);
  }, [slot, openRow, openDate]);

  const open = useCallback((row: string, date: string, el: HTMLElement) => {
    reopen.current = null;
    setSelection((prev) => (prev?.open && prev.row === row && prev.date === date ? { ...prev, open: false } : { row, date, anchor: el, cell: el, open: true }));
  }, []);
  const close = useCallback(() => setSelection((prev) => prev && { ...prev, open: false }), []);
  const moveTo = (date: string | undefined) => (date && selection
    ? () => {
      const el = findDayCell(gridRef.current, `${selection.row}|${date}`);
      if (el) setSelection({ ...selection, date, cell: el });
    }
    : undefined);
  const openDateIn = (row: string) => (selection?.open && selection.row === row ? selection.date : undefined);
  return { selection, open, close, moveTo, openDateIn };
};

export type DayPopupPlace = Pick<Selection, 'anchor' | 'cell' | 'open'>;
