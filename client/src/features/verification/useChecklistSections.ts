import { useCallback, useMemo, useState } from 'react';
import { useOrgToday } from '../checklist/useOrgToday';
import { buildSections } from './checklistSections';
import type { ChecklistRow, GroupBy } from './verificationModel';

export const useChecklistSections = (rows: ChecklistRow[], groupBy: GroupBy) => {
  const today = useOrgToday();
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const sections = useMemo(() => (groupBy === 'date' ? buildSections(rows, today) : []), [rows, groupBy, today]);
  const openRows = useMemo(
    () => (groupBy === 'date' ? sections.filter((s) => !collapsed.has(s.key)).flatMap((s) => s.rows) : rows),
    [groupBy, sections, collapsed, rows],
  );

  const toggleSection = useCallback((key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  return { sections, openRows, collapsed, toggleSection };
};
