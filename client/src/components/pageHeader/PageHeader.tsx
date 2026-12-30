import { useContext, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPageLabel } from '../../lib/pageLabels';
import { GradientIconTile } from '../gradientIconTile';
import { PageHeaderTitleContext } from './pageHeaderContext';

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** The actions are hidden on phones, so the row is too and leaves no empty gap. */
  actionsDesktopOnly?: boolean;
}

export const PageHeader = ({ icon, title, subtitle, actions, actionsDesktopOnly = false }: PageHeaderProps) => {
  const showTitle = useContext(PageHeaderTitleContext);
  const { pathname } = useLocation();
  if (!showTitle) {
    return actions ? (
      <div className="flex items-center justify-end gap-2 flex-wrap">
        <h1 className="sr-only">{title}</h1>
        {actions}
      </div>
    ) : (
      <h1 className="sr-only">{title}</h1>
    );
  }
  // The top bar already names the page, so the page itself opens on its content.
  if (getPageLabel(pathname)) {
    return (
      <>
        <h1 className="sr-only">{title}</h1>
        {(subtitle || actions) && (
          <div className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-3', (!actions || actionsDesktopOnly) && 'max-sm:hidden')}>
            {subtitle && <p className="max-w-2xl text-sm text-text-muted max-sm:hidden">{subtitle}</p>}
            {actions && <div className="flex flex-wrap items-center gap-2 sm:ml-auto">{actions}</div>}
          </div>
        )}
      </>
    );
  }
  return (
      <div className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-3', actionsDesktopOnly && 'max-sm:hidden')}>
        <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
          <GradientIconTile icon={icon} />
          <div className="flex flex-col gap-0.5 min-w-0">
            <h1 className="t-title font-display font-bold tracking-tight text-text">{title}</h1>
            {subtitle && <p className="hidden sm:block text-sm font-display text-text-muted max-w-2xl">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>
  );
};
