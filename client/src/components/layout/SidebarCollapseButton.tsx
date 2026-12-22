import { ChevronLeft, ChevronRight } from 'lucide-react';

/** The round handle on the sidebar's edge. Its parent must be `relative` with `p-3` around the sidebar. */
export const SidebarCollapseButton = ({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) => {
  const label = isOpen ? 'Collapse sidebar' : 'Expand sidebar';
  const Icon = isOpen ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={isOpen}
      title={label}
      className="absolute top-1/2 right-3 z-30 flex size-6 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface text-text-muted outline-none transition-colors duration-150 ease-out cursor-pointer hover:text-primary-600 hover:border-primary-300 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 after:absolute after:-inset-2.5 after:rounded-full after:content-['']"
    >
      <Icon size={16} strokeWidth={2.5} />
    </button>
  );
};
