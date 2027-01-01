import { useMemo, useState } from 'react';
import { BellRing, CheckCheck, ListChecks, Repeat, Search, Siren, TrendingDown } from 'lucide-react';
import { SidePanel } from '../../components/sidePanel';
import { Button, EmptyState, Input, SlidingTabs, TabSlide, type SlidingTabOption } from '../../components';
import type { PersonStatus } from '../../api/exceptions';
import { useNow, useRemindMutation } from './useAttention';
import { AttentionPersonRow } from './AttentionParts';
import { remindedRecently } from './attentionDisplay';
import { useIsReadOnlyViewer } from '../owner/useReadOnlyViewer';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'red' | 'orange' | 'repeat';

interface AttentionAllSheetProps {
  open: boolean;
  onClose: () => void;
  people: PersonStatus[];
  onOpenPerson: (userId: string) => void;
}

export const AttentionAllSheet = ({ open, onClose, people, onOpenPerson }: AttentionAllSheetProps) => {
  const remind = useRemindMutation();
  const readOnly = useIsReadOnlyViewer();
  const now = useNow();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const counts = useMemo(() => ({
    all: people.length,
    red: people.filter((p) => p.level === 'red').length,
    orange: people.filter((p) => p.level === 'orange').length,
    repeat: people.filter((p) => p.missedStreak >= 2).length,
  }), [people]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((p) => {
      if (filter === 'red' && p.level !== 'red') return false;
      if (filter === 'orange' && p.level !== 'orange') return false;
      if (filter === 'repeat' && p.missedStreak < 2) return false;
      if (!q) return true;
      return [p.name, p.departmentName, p.storeName].some((v) => v?.toLowerCase().includes(q));
    });
  }, [people, query, filter]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const remindable = shown.filter((p) => !remindedRecently(p.lastRemindedAt, now));
  const allShownSelected = shown.length > 0 && shown.every((p) => selected.has(p.userId));
  const targetIds = selecting ? [...selected] : remindable.map((p) => p.userId);

  const send = () => {
    if (!targetIds.length) return;
    remind.mutate(targetIds, {
      onSuccess: () => {
        setSelected(new Set());
        setSelecting(false);
      },
    });
  };

  const FILTERS: SlidingTabOption<Filter>[] = [
    { value: 'all', label: 'All', badge: counts.all },
    { value: 'red', label: 'Needs you now', shortLabel: 'Now', icon: Siren, badge: counts.red, badgeTone: 'danger' },
    { value: 'orange', label: 'Falling behind', shortLabel: 'Behind', icon: TrendingDown, badge: counts.orange },
    ...(counts.repeat ? [{ value: 'repeat' as const, label: 'Repeat misses', shortLabel: 'Repeat', icon: Repeat, badge: counts.repeat }] : []),
  ];

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title="People to chase"
      description="Red needs you now, orange is falling behind. Tap a name for their live score."
      toolbar={(
        <>
          <Input id="attention-search" icon={Search} placeholder="Search name, department or store" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" aria-label="Search people" />
          <SlidingTabs label="Show" value={filter} options={FILTERS} onChange={setFilter} size="sm" fill="phone" className="max-sm:w-full" />
        </>
      )}
      footer={people.length > 0 && !readOnly && (
        <>
            {selecting ? (
              <>
                <Button type="button" variant="outline" onClick={() => setSelected(allShownSelected ? new Set() : new Set(shown.map((p) => p.userId)))}>
                  {allShownSelected ? 'Clear' : 'Select all'}
                </Button>
                <Button type="button" variant="outline" onClick={() => { setSelecting(false); setSelected(new Set()); }}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" onClick={() => setSelecting(true)}>
                <ListChecks className="size-4" aria-hidden />
                Select
              </Button>
            )}
            <Button type="button" variant="primary" className="flex-1" onClick={send} isLoading={remind.isPending} disabled={targetIds.length === 0}>
              <BellRing className="size-4" aria-hidden />
              {selecting ? `Remind ${selected.size || ''}`.trim() : `Remind ${remindable.length} shown`}
            </Button>
        </>
      )}
    >
          <TabSlide at={FILTERS.findIndex((t) => t.value === filter)}>
          {shown.length === 0 ? (
            <div>
              <EmptyState size="compact" tone={people.length ? 'neutral' : 'success'} icon={CheckCheck} title={people.length ? 'Nobody matches' : 'Everyone is on track'} description={people.length ? 'Try another name or filter.' : 'Nobody to chase right now.'} />
            </div>
          ) : (
            <div className={cn(CARD_CLASS, 'flex flex-col divide-y divide-border/50 overflow-clip')}>
              {shown.map((p) => (
                <AttentionPersonRow key={p.userId} person={p} onOpen={onOpenPerson} selectable={selecting && !readOnly} selected={selected.has(p.userId)} onToggle={toggle} />
              ))}
            </div>
          )}
          </TabSlide>
    </SidePanel>
  );
};
