import { ChevronDown, MoreHorizontal, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../button';
import { DETAIL_FOOTER_CLASS } from '../detailLayout';
import { Dropdown } from '../dropdown';

export interface DetailAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  destructive?: boolean;
}

interface DetailActionsProps {
  /** The one thing this person should do next. */
  primary: DetailAction | null;
  /** Everything else they may do. One is shown as a button, more go in a menu. */
  others: DetailAction[];
  isBusy: boolean;
}

const WIDE_ON_PHONE = 'max-sm:min-w-0 max-sm:flex-1 font-display';

/** The bar at the bottom of a detail sheet. It is not there when this person can do nothing. */
export const DetailActions = ({ primary, others, isBusy }: DetailActionsProps) => {
  if (!primary && !others.length) return null;

  const [only] = others;
  const secondary = !only ? null : others.length === 1 ? (
    <Button
      variant="outline"
      size="sm"
      onClick={only.onClick}
      disabled={isBusy}
      isLoading={!primary && isBusy}
      className={cn(WIDE_ON_PHONE, only.destructive && 'text-danger hover:bg-danger/10 hover:text-danger')}
    >
      {(primary || !isBusy) && <only.icon aria-hidden="true" />}
      {only.label}
    </Button>
  ) : (
    <Dropdown
      title="Change status"
      items={others.map(({ destructive, ...action }, i) => ({ ...action, variant: destructive ? 'destructive' as const : undefined, separatorBefore: destructive && i > 0 }))}
      trigger={primary ? (
        <Button variant="outline" size="sm" className="px-2.5 pointer-coarse:min-w-11" aria-label="More status actions"><MoreHorizontal /></Button>
      ) : (
        <Button variant="outline" size="sm" className={WIDE_ON_PHONE} isLoading={isBusy}>
          Change status
          <ChevronDown aria-hidden="true" />
        </Button>
      )}
    />
  );

  return (
    <div className={cn(DETAIL_FOOTER_CLASS, 'flex items-center justify-end gap-2')}>
      {primary && (
        <Button size="sm" className={WIDE_ON_PHONE} isLoading={isBusy} onClick={primary.onClick}>
          {!isBusy && <primary.icon aria-hidden="true" />}
          {primary.label}
        </Button>
      )}
      {secondary}
    </div>
  );
};
