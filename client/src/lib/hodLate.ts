const DAY_MS = 86_400_000;

/** How many days something may wait on the HOD before it is called out in red, and before the red turns solid. */
export const HOD_LATE_DAYS = 8;
export const HOD_VERY_LATE_DAYS = 10;

export interface HodWait {
  days: number;
  veryLate: boolean;
}

export interface HodLateCounts {
  late: number;
  veryLate: number;
}

/** How long the HOD has kept something waiting, or null while it is still within the days allowed. */
export const hodWaitOf = (since: number, now: number): HodWait | null => {
  const waited = now - since;
  if (waited <= HOD_LATE_DAYS * DAY_MS) return null;
  return { days: Math.floor(waited / DAY_MS), veryLate: waited > HOD_VERY_LATE_DAYS * DAY_MS };
};

export const countHodLate = (waits: readonly (HodWait | null)[]): HodLateCounts => ({
  late: waits.filter((wait) => wait !== null).length,
  veryLate: waits.filter((wait) => wait?.veryLate).length,
});
