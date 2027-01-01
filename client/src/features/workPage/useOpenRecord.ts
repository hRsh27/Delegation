import { useState } from 'react';
import { useDetailBeside } from './RecordDetail';

/** Which record of a list is open. Beside the list the first one is open until another is picked; elsewhere nothing is. */
export const useOpenRecord = <T extends { id: string }>(records: readonly T[], initialId: string | null = null) => {
  const beside = useDetailBeside();
  const [pickedId, setPickedId] = useState(initialId);
  const picked = records.find((r) => r.id === pickedId);
  const record = picked ?? (beside ? records[0] : undefined);
  return {
    record,
    /** The row to tint, only while its details are in view beside it. */
    selectedId: beside ? record?.id : undefined,
    open: (next: { id: string }) => setPickedId(next.id),
    close: () => setPickedId(null),
  };
};
