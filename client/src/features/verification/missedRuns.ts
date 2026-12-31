import type { Role } from '../../api/auth';

/** Only those who look after every store see what was never sent in. */
export const seesMissedRuns = (role: Role | null | undefined): boolean => role === 'ADMIN' || role === 'PC';
