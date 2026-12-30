import { LayoutGrid, Table2 } from 'lucide-react';
import type { ViewTab } from '../../../components';

export type AuditView = 'table' | 'card';

/** The table is for wider screens: a phone always shows cards. */
export const AUDIT_VIEWS: ViewTab<AuditView>[] = [
  { key: 'table', label: 'Table', icon: Table2, mobileHidden: true },
  { key: 'card', label: 'Cards', icon: LayoutGrid },
];

/** One choice for the audits and for the dates inside them. */
export const AUDIT_VIEW_KEY = 'view:audit-history';
