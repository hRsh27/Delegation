import { useState } from 'react';

/** Menu groups start closed; the one holding the current page opens, also when you move to it later. */
export const useExpandedGroups = (activeKey: string | undefined) => {
  const [expandedKeys, setExpandedKeys] = useState<ReadonlySet<string>>(() => new Set(activeKey ? [activeKey] : []));
  const [lastActiveKey, setLastActiveKey] = useState(activeKey);

  if (activeKey !== lastActiveKey) {
    setLastActiveKey(activeKey);
    if (activeKey) setExpandedKeys((prev) => new Set(prev).add(activeKey));
  }

  const toggleExpanded = (key: string) =>
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return { expandedKeys, toggleExpanded };
};
