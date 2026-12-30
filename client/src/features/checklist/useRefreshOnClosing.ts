import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/** Loads the lists and figures again when a checklist on screen closes, so it moves to Missed at once. `closed` is how many of the listed ones have. */
export const useRefreshOnClosing = (closed: number) => {
  const queryClient = useQueryClient();
  const seen = useRef(0);
  useEffect(() => {
    const more = closed > seen.current;
    seen.current = closed;
    if (more) void queryClient.invalidateQueries({ queryKey: ['checklist-instances'] });
  }, [closed, queryClient]);
};
