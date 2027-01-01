import { useState } from 'react';
import { useDetailBeside } from './RecordDetail';

/** Which record of a list is open. Beside the list the first one is open until another is picked; elsewhere nothing is. */
export const useOpenRecord = <T extends { id: string }>(records: readonly T[], initialId: string | null = null) => {
  const beside = useDetailBeside();
  const [pickedId, setPickedId] = useState(initialId);
  const picked = records.find((r) => r.id === pickedId);
  const record = picked ?? (beside ? records[0] : undefined);
  /** The record `by` places away in the list, kept inside it. */
  const neighbour = (by: number) => {
    const at = records.findIndex((r) => r.id === record?.id);
    return records[Math.min(records.length - 1, Math.max(0, at + by))];
  };
  return {
    record,
    /** The row to tint, only while its details are in view beside it. */
    selectedId: beside ? record?.id : undefined,
    open: (next: { id: string }) => setPickedId(next.id),
    close: () => setPickedId(null),
    /** Steps through the list beside the details. */
    step: (by: 1 | -1) => { const next = neighbour(by); if (beside && next) setPickedId(next.id); },
    /** For a record that leaves the list: on to the one after it, or back to the list where that is a page. */
    leave: () => {
      const next = neighbour(1);
      const after = next?.id === record?.id ? neighbour(-1) : next;
      setPickedId(beside && after ? after.id : null);
    },
  };
};
