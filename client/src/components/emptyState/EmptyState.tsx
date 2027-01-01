import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '../button';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  /** Hide it below md, where the page's floating + already does the same thing. */
  desktopOnly?: boolean;
}

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  tone?: 'neutral' | 'success';
  action?: EmptyStateAction;
  size?: 'default' | 'compact';
  className?: string;
}

const TONE_ICON_CLASS = {
  neutral: 'text-text-muted',
  success: 'text-success',
} as const;

export const EmptyState = ({ icon: Icon, title, description, tone = 'neutral', action, size = 'default', className = '' }: EmptyStateProps) => {
  if (size === 'compact') {
    return (
      <div className={`flex flex-col items-center justify-center gap-1.5 min-h-28 px-4 py-4 text-center border border-border rounded-xl bg-surface/30 ${className}`}>
        <Icon size={16} className={TONE_ICON_CLASS[tone]} strokeWidth={1.75} />
        <p className="t-meta font-display font-medium text-text-muted">{title}</p>
        {description && <p className="t-meta font-display text-text-light">{description}</p>}
        {action && (
          <Button variant="outline" size="sm" onClick={action.onClick} className={`min-h-11 sm:min-h-0 rounded-md font-medium${action.desktopOnly ? ' max-md:hidden' : ''}`}>
            {action.icon && <action.icon size={14} />}
            {action.label}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={cn(CARD_CLASS, 'flex flex-col items-center justify-center py-10 px-5 text-center sm:py-14 sm:px-6', className)}>
      <Icon size={24} strokeWidth={1.5} className={`mb-3 ${TONE_ICON_CLASS[tone]}`} aria-hidden="true" />
      <h3 className="t-card font-display font-semibold text-text">{title}</h3>
      {description && (
        <p className="text-sm font-display text-text-muted mt-1 max-w-sm">{description}</p>
      )}
      {action && (
        <Button variant="outline" size="sm" onClick={action.onClick} className={`mt-5 min-h-11 rounded-md font-medium sm:min-h-0${action.desktopOnly ? ' max-md:hidden' : ''}`}>
          {action.icon && <action.icon size={14} />}
          {action.label}
        </Button>
      )}
    </div>
  );
};
