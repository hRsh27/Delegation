import type { Role } from '../api/auth';

/** A PC is an admin by another name: whatever an admin may do to a ticket or a delegation, a PC may too. */
export const isAdminOrPc = (role: Role | null | undefined): boolean => role === 'ADMIN' || role === 'PC';
