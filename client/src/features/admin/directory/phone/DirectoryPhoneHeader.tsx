import { EllipsisVertical, PanelLeft, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dropdown } from '../../../../components';
import { useAdminMenu } from '../../../../components/layout/adminMenuContext';
import { PHONE_ICON_BUTTON } from '../../../../components/iconButton';

interface PhoneTab<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
  count?: number;
}

interface DirectoryPhoneHeaderProps<T extends string> {
  title: string;
  tabs: PhoneTab<T>[];
  more: PhoneTab<T>[];
  active: T;
  onSelect: (value: T) => void;
  onAddSlot: (el: HTMLElement | null) => void;
}

export const DirectoryPhoneHeader = <T extends string>({ title, tabs, more, active, onSelect, onAddSlot }: DirectoryPhoneHeaderProps<T>) => {
  const openMenu = useAdminMenu();
  return (
    <header className="flex flex-col sm:hidden">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h1 className="min-w-0 t-title font-display font-bold text-text">{title}</h1>
        <div className="-mr-2 flex shrink-0 items-center">
          <span ref={onAddSlot} className="contents" />
          <Dropdown
            title="More"
            items={[
              ...more.map(({ value, label, icon }) => ({ label, icon, onClick: () => onSelect(value) })),
              ...(openMenu ? [{ label: 'All admin pages', icon: PanelLeft, onClick: openMenu, separatorBefore: true }] : []),
            ]}
            trigger={
              <button type="button" aria-label="More pages" className={PHONE_ICON_BUTTON}>
                <EllipsisVertical size={20} aria-hidden="true" />
              </button>
            }
          />
        </div>
      </div>
      <nav aria-label="People and teams" className="flex gap-5 border-b border-border">
        {tabs.map(({ value, label, count }) => {
          const on = value === active;
          return (
            <button
              key={value}
              type="button"
              aria-current={on ? 'page' : undefined}
              onClick={() => onSelect(value)}
              className={cn(
                '-mb-px flex min-h-11 cursor-pointer items-center gap-1.5 border-b-2 text-sm font-display outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary-500/40',
                on ? 'border-primary-600 font-bold text-text dark:border-primary-400' : 'border-transparent font-semibold text-text-muted hover:text-text',
              )}
            >
              {label}
              {count !== undefined && <span className="t-meta tabular-nums">{count}</span>}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
