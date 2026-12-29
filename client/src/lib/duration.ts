const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/** "3 days" or "5 hours": enough to say how long something has waited. Under an hour reads as "1 hour". */
export const roughSpan = (ms: number): string => {
  const days = Math.floor(ms / DAY_MS);
  if (days >= 1) return `${days} ${days === 1 ? 'day' : 'days'}`;
  const hours = Math.max(1, Math.floor(ms / HOUR_MS));
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
};
