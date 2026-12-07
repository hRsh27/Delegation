import type { ReactNode } from 'react';
import { CheckCircle2, CheckCheck, Keyboard, Loader2, SearchX, History } from 'lucide-react';
import { Button, EmptyState, InlineError, Skeleton } from '../../components';
import { ChecklistQueueRow } from './ChecklistQueueRow';
import { ChecklistQueueListRow } from './ChecklistQueueListRow';
import { ChecklistQueueTable } from './ChecklistQueueTable';
import { ROW_GRID, rowLayoutOf, type ChecklistQueueLayout, type RowLayout } from './checklistQueueLayout';
import { ChecklistSectionHeader } from './ChecklistSectionHeader';
import type { ChecklistSection } from './checklistSections';
import type { BulkProgress } from './useBulkApprove';
import type { ChecklistRow } from './verificationModel';

const SkeletonRow = () => (
  <li className="flex flex-col gap-3 p-3 sm:p-4 rounded-xl border border-border/60 bg-surface" aria-hidden>
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-1.5 flex-1 min-w-0">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-3 w-12" />
    </div>
    <div className="flex gap-1.5">
      <Skeleton className="h-6 w-28 rounded-full" />
      <Skeleton className="h-6 w-24 rounded-full" />
    </div>
  </li>
);

interface ChecklistListProps {
  rows: ChecklistRow[];
  sections: ChecklistSection[];
  collapsed: ReadonlySet<string>;
  onToggleSection: (key: string) => void;
  onApproveClean?: (section: ChecklistSection) => void;
  showDates?: boolean;
  activeId: string | null;
  isPending: boolean;
  loadFailed: boolean;
  onRetry: () => void;
  filtersActive: boolean;
  onClearFilters: () => void;
  onShowDecided?: () => void;
  /** The page shows one empty state for every list, so this list stays quiet when empty. */
  hideEmpty?: boolean;
  cleanCount?: number;
  bulk?: BulkProgress | null;
  onApproveAllClean?: () => void;
  onApproveAll?: () => void;
  hasMore: boolean;
  remaining: number;
  isFetchingMore: boolean;
  onLoadMore: () => void;
  onShowShortcuts?: () => void;
  showDepartment?: boolean;
  inlineActions?: 'below-lg' | 'always';
  heading?: string;
  titleSlot?: ReactNode;
  /** The layout switch for this section, shown in its header. */
  layoutControl?: ReactNode;
  layout?: ChecklistQueueLayout;
  onOpen: (id: string) => void;
  onApprove: (id: string) => void;
  onSendBack: (id: string) => void;
  onSendBackItem?: (id: string, itemId: string) => void;
}

export const ChecklistList = ({
  rows, sections, collapsed, onToggleSection, onApproveClean, showDates = false, activeId, isPending, loadFailed, onRetry, filtersActive, onClearFilters, onShowDecided, hideEmpty = false,
  cleanCount = 0, bulk = null, onApproveAllClean, onApproveAll, hasMore, remaining, isFetchingMore, onLoadMore, onShowShortcuts,
  showDepartment = true, inlineActions = 'below-lg', heading = 'Checklists', titleSlot, layoutControl, layout = 'cards', onOpen, onApprove, onSendBack, onSendBackItem,
}: ChecklistListProps) => {
  const severalCleanSections = sections.filter((section) => section.cleanIds.length > 0).length > 1;
  const headerOf = (section: ChecklistSection) => (
    <ChecklistSectionHeader
      section={section}
      open={!collapsed.has(section.key)}
      busy={!!bulk}
      onToggle={onToggleSection}
      onApproveClean={onApproveClean}
    />
  );
  const renderSections = (kind: RowLayout) => (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.key} aria-label={[section.label, section.detail].filter(Boolean).join(', ')} className="flex min-w-0 flex-col gap-2">
          {headerOf(section)}
          {!collapsed.has(section.key) && (
            <ul className={ROW_GRID[kind]}>
              {section.rows.map((row) => (kind === 'list' ? (
                <ChecklistQueueListRow
                  key={row.id}
                  row={row}
                  active={row.id === activeId}
                  showDepartment={showDepartment}
                  showDate={showDates || row.multiDay}
                  onOpen={onOpen}
                  onApprove={onApprove}
                  onSendBack={onSendBack}
                />
              ) : (
                <ChecklistQueueRow
                  key={row.id}
                  row={row}
                  active={row.id === activeId}
                  showDepartment={showDepartment}
                  showDate={showDates || row.multiDay}
                  inlineActions={inlineActions}
                  onOpen={onOpen}
                  onApprove={onApprove}
                  onSendBack={onSendBack}
                  onSendBackItem={onSendBackItem}
                />
              )))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );

  return (
  <section className="flex flex-col gap-3 min-w-0" aria-label={heading}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      {titleSlot ?? (
        <div className="flex items-center gap-2">
          <h2 className="t-section font-display font-bold text-text">{heading}</h2>
          {!isPending && rows.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-border/50 t-meta font-display font-medium text-text-muted tabular-nums">{rows.length}</span>
          )}
        </div>
      )}
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
        {layoutControl}
        {bulk && (
          <span role="status" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 t-meta font-display font-semibold tabular-nums text-success">
            <Loader2 size={13} className="animate-spin motion-reduce:animate-none" aria-hidden />
            Approving {Math.min(bulk.done + 1, bulk.total)} of {bulk.total}
          </span>
        )}
        {onShowShortcuts && (
          <Button size="sm" variant="ghost" className="hidden lg:inline-flex" onClick={onShowShortcuts}>
            <Keyboard size={14} aria-hidden />
            Shortcuts
          </Button>
        )}
        {onApproveAll && rows.length > 0 && (
          <Button
            size="sm"
            className="bg-success text-white hover:bg-success/90 hover:text-white max-sm:flex-auto"
            disabled={!!bulk}
            onClick={onApproveAll}
          >
            <CheckCheck size={14} aria-hidden />
            Approve all {rows.length}
          </Button>
        )}
        {severalCleanSections && onApproveAllClean && cleanCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="border-success/40 text-success hover:bg-success/10 hover:border-success/60 hover:text-success max-sm:flex-auto"
            disabled={!!bulk}
            onClick={onApproveAllClean}
          >
            <CheckCheck size={14} aria-hidden />
            Approve {cleanCount} with no issues
          </Button>
        )}
      </div>
    </div>

    {loadFailed && <InlineError message="We couldn't load the checklists waiting for review. Check your connection and try again." onRetry={onRetry} />}

    {isPending && <ul className={ROW_GRID[rowLayoutOf(layout)]}><SkeletonRow /><SkeletonRow /><SkeletonRow /></ul>}

    {!isPending && !loadFailed && rows.length === 0 && !hideEmpty && (
      filtersActive ? (
        <EmptyState
          icon={SearchX}
          title="No checklists match these filters"
          description="Try another store, person or age, or clear the search."
          action={{ label: 'Clear filters', onClick: onClearFilters }}
        />
      ) : (
        <EmptyState
          icon={CheckCircle2}
          tone="success"
          title="All caught up"
          description="No checklists are waiting for your review."
          action={onShowDecided ? { label: "See today's decisions", onClick: onShowDecided, icon: History } : undefined}
        />
      )
    )}

    {rows.length > 0 && layout === 'table' && (
      <>
        <div className="hidden md:block">
          <ChecklistQueueTable
            sections={sections}
            collapsed={collapsed}
            renderHeader={headerOf}
            activeId={activeId}
            showDepartment={showDepartment}
            showDates={showDates}
            onOpen={onOpen}
            onApprove={onApprove}
            onSendBack={onSendBack}
          />
        </div>
        <div className="md:hidden">{renderSections('list')}</div>
      </>
    )}

    {rows.length > 0 && layout !== 'table' && (
      <>
        <div className="hidden md:block">{renderSections(rowLayoutOf(layout))}</div>
        <div className="md:hidden">{renderSections('list')}</div>
      </>
    )}

    {!isPending && hasMore && (
      <div className="flex flex-col items-center gap-1.5">
        <Button variant="outline" size="sm" isLoading={isFetchingMore} onClick={onLoadMore} className="pointer-coarse:h-11">
          Load more ({remaining} remaining)
        </Button>
        <p className="t-meta font-display text-text-muted text-center">Sorting and filters work on the checklists loaded so far.</p>
      </div>
    )}
  </section>
  );
};
