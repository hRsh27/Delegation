import { useEffect, useMemo, useRef } from 'react';
import { Layers, ListTodo } from 'lucide-react';
import { Modal } from '../../../../components';
import { cn } from '@/lib/utils';
import { PhoneFrame, QuestionPreviewCard } from './QuestionPhonePreview';
import type { ItemDraft } from '../itemDraft';

interface ChecklistPhonePreviewProps {
  name: string;
  itemDrafts: ItemDraft[];
  activeKey?: string | null;
  className?: string;
}

type PreviewGroup = { section: string | null; items: { draft: ItemDraft; index: number }[] };

const groupInOrder = (drafts: ItemDraft[]): PreviewGroup[] =>
  drafts.reduce<PreviewGroup[]>((groups, draft, index) => {
    const section = draft.section ?? null;
    const last = groups[groups.length - 1];
    if (last && last.section === section) last.items.push({ draft, index });
    else groups.push({ section, items: [{ draft, index }] });
    return groups;
  }, []);

export const ChecklistPhonePreview = ({ name, itemDrafts, activeKey, className }: ChecklistPhonePreviewProps) => {
  const visible = useMemo(() => itemDrafts.filter((d) => d.label.trim() || d.key === activeKey), [itemDrafts, activeKey]);
  const savedCount = useMemo(() => itemDrafts.reduce((n, d) => (d.label.trim() ? n + 1 : n), 0), [itemDrafts]);
  const groups = useMemo(() => groupInOrder(visible), [visible]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasSections = groups.some((g) => g.section);

  useEffect(() => {
    if (!activeKey) return;
    const target = scrollRef.current?.querySelector<HTMLElement>(`[data-preview-key="${CSS.escape(activeKey)}"]`);
    target?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeKey]);

  return (
    <PhoneFrame className={className}>
      <div className="flex shrink-0 flex-col gap-2.5 rounded-2xl border border-border/60 bg-primary-500/8 px-3.5 py-3.5 dark:bg-primary-500/12">
        <p className="text-sm font-display font-bold leading-snug text-text break-words">
          {name.trim() || <span className="font-semibold italic text-text-light">Untitled checklist</span>}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="t-meta font-display font-semibold text-text-secondary tabular-nums">0 of {savedCount} done</span>
          <span className="t-meta font-display font-bold text-text-muted tabular-nums">0%</span>
        </div>
        <span aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
          <span className="block h-full w-0 rounded-full bg-primary-600" />
        </span>
      </div>

      <div ref={scrollRef} className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 px-5 py-10 text-center">
            <ListTodo size={28} className="text-text-light" aria-hidden />
            <p className="t-meta font-display font-medium text-text-muted">Your questions show up here as you add them.</p>
          </div>
        ) : (
          groups.map((group, groupIndex) => (
            <div key={`${group.section ?? 'none'}-${groupIndex}`} className="flex flex-col gap-2">
              {hasSections && (
                <span className="flex items-center gap-1.5 border-l-2 border-primary-400/60 pl-2 t-meta font-display font-bold text-text-secondary">
                  <Layers size={12} className="shrink-0 text-primary-500/70" aria-hidden />
                  <span className="min-w-0 break-words">{group.section ?? 'Other questions'}</span>
                  <span className="shrink-0 font-medium tabular-nums text-text-light">{group.items.length}</span>
                </span>
              )}
              {group.items.map(({ draft, index }) => (
                <div key={draft.key} data-preview-key={draft.key} className="scroll-mt-2">
                  <QuestionPreviewCard draft={draft} index={index} highlighted={draft.key === activeKey} />
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </PhoneFrame>
  );
};

export const ChecklistPreviewSheet = ({
  open, onClose, name, itemDrafts,
}: { open: boolean; onClose: () => void; name: string; itemDrafts: ItemDraft[] }) => (
  <Modal hideDescriptionOnPhone
    open={open}
    onClose={onClose}
    title="How staff see it"
    description="The whole checklist, as it looks on a phone."
    size="md"
    bodyClassName="overflow-clip"
  >
    <ChecklistPhonePreview name={name} itemDrafts={itemDrafts} className={cn('h-[68dvh]')} />
  </Modal>
);
