import { createElement } from 'react';
import { ROLE_LOOK, badgeTone, type BadgeTone, type SelectDropdownOption } from '../../../components';
import type { Role } from '../../../api/auth';
import { ROLE_META } from '../roleBadge';
import { RoleTile } from './RoleTile';

/** A role's badge: a band picked from the role, with the role's own colour on the tile. */
export const roleBadgeTone = (role: Role): BadgeTone => ({ band: badgeTone(role).band, solid: ROLE_LOOK[role].tone });

/** How far a role sees, in a few words. */
export const REACH_LABEL = { own: 'Sees own work', department: 'Sees their team', all: 'Sees everyone' } as const;

/** A role in a list: its name, and how far it sees. */
export const roleOption = (role: Role): SelectDropdownOption<Role> => ({
  value: role,
  label: ROLE_META[role].label,
  hint: REACH_LABEL[ROLE_META[role].scope],
  lead: createElement(RoleTile, { role }),
});
