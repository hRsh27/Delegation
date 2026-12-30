import { ADMIN_AREA_ROLES, type Role } from '../api/auth';

/** Whose app a person may open as a read-only preview: an Admin anyone but another Admin, a PC anyone but an Admin or the Owner. */
export const canPreviewRole = (viewer: Role | undefined, target: Role): boolean =>
  !!viewer && ADMIN_AREA_ROLES.includes(viewer) && target !== 'ADMIN' && (viewer === 'ADMIN' || target !== 'OWNER');
