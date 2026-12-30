import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import { GripVertical, Plus, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { useConfirm } from '@/components/confirmDialog';
import { Button, Input } from '../../../../components';
import type { ItemDraft } from '../itemDraft';
import {
  UNGROUPED, MAX_CHECKLIST_ITEMS, MAX_SECTION_NAME_LENGTH, type SectionId,
  groupBySection, containerOrderFor, normalizeItemOrder, cloneItemDraft, copiedSectionName,
} from '../itemSections';
import { useIsPhone } from '../../../../lib/useMediaQuery';
import { DRAG_SLOP_PX } from '../../../../lib/dragSlop';
import { revealAfterRender, questionFieldOf } from './reveal';
import { questionProblem } from './questionProblem';
import { QuestionEditSheet } from './phone/QuestionEditSheet';
import { QuestionPhoneRow } from './phone/QuestionPhoneRow';
import { QuestionRow } from './QuestionRow';
import { QuestionSection } from './QuestionSection';
import type { SectionSettings } from './SectionSettingsDialog';

const sectionSettingsOf = (drafts: ItemDraft[], name: string): SectionSettings => {
  const first = drafts.find((d) => d.section === name);
  return { floor: first?.floor ?? null, sectionOwnerId: first?.sectionOwnerId ?? null };
};

interface BuilderItemsListProps {
  itemDrafts: ItemDraft[];
  setItemDrafts: Dispatch<SetStateAction<ItemDraft[]>>;
  onUpdateDraft: (key: string, patch: Partial<ItemDraft>) => void;
  onRemoveItem: (key: string) => void;
  sections: string[];
  setSections: Dispatch<SetStateAction<string[]>>;
  activeSection: string | null;
  setActiveSection: Dispatch<SetStateAction<string | null>>;
  storeIds?: string[];
  validPersonIds?: ReadonlySet<string> | null;
  onAddQuestion: (section: string | null) => void;
  onPreviewAll: () => void;
}

const collisionDetection: CollisionDetection = (args) => {
  const withinPointer = pointerWithin(args);
  return withinPointer.length > 0 ? withinPointer : rectIntersection(args);
};

const OPEN_ON_LOAD_UP_TO = 3;

const MOUSE_SENSOR_OPTIONS = { activationConstraint: { distance: DRAG_SLOP_PX } };
const TOUCH_SENSOR_OPTIONS = { activationConstraint: { delay: 220, tolerance: 6 } };
const KEYBOARD_SENSOR_OPTIONS = { coordinateGetter: sortableKeyboardCoordinates };

export const BuilderItemsList = ({
  itemDrafts,
  setItemDrafts,
  onUpdateDraft,
  onRemoveItem,
  sections,
  setSections,
  activeSection,
  setActiveSection,
  storeIds,
  validPersonIds,
  onAddQuestion,
  onPreviewAll,
}: BuilderItemsListProps) => {
  const confirm = useConfirm();
  const phone = useIsPhone();
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [namingSection, setNamingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(() => new Set(itemDrafts.length <= OPEN_ON_LOAD_UP_TO ? itemDrafts.map((d) => d.key) : []));
  const knownKeys = useRef<ReadonlySet<string>>(new Set(itemDrafts.map((d) => d.key)));
  const loaded = useRef(itemDrafts.length > 0);
  const [enteringKeys, setEnteringKeys] = useState<ReadonlySet<string>>(() => new Set());
  const currentKeys = itemDrafts.map((d) => d.key).join('|');
  useEffect(() => {
    const keys = currentKeys ? currentKeys.split('|') : [];
    const added = keys.filter((key) => !knownKeys.current.has(key));
    knownKeys.current = new Set(keys);
    if (!added.length) return;
    if (!loaded.current) {
      loaded.current = true;
      setOpenKeys(new Set(keys.length <= OPEN_ON_LOAD_UP_TO ? keys : []));
      return;
    }
    setOpenKeys((prev) => new Set([...prev, ...added]));
    setEnteringKeys(new Set(added));
  }, [currentKeys]);
  const toggleOpen = useCallback((key: string) => setOpenKeys((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  }), []);
  const openCount = itemDrafts.reduce((n, d) => (openKeys.has(d.key) ? n + 1 : n), 0);
  const allOpen = openCount === itemDrafts.length && itemDrafts.length > 0;

  const sensors = useSensors(
    useSensor(MouseSensor, MOUSE_SENSOR_OPTIONS),
    useSensor(TouchSensor, TOUCH_SENSOR_OPTIONS),
    useSensor(KeyboardSensor, KEYBOARD_SENSOR_OPTIONS),
  );

  const containerOrder = useMemo<SectionId[]>(() => containerOrderFor(sections), [sections]);
  const groups = useMemo(() => groupBySection(itemDrafts, sections), [itemDrafts, sections]);
  const indexByKey = useMemo(() => new Map(itemDrafts.map((d, i) => [d.key, i] as const)), [itemDrafts]);
  const activeDraft = activeKey ? itemDrafts.find((d) => d.key === activeKey) : undefined;

  const itemDraftsRef = useRef(itemDrafts);
  useEffect(() => { itemDraftsRef.current = itemDrafts; });

  const isDuplicateSectionName = newSectionName.trim().length > 0 && sections.includes(newSectionName.trim());

  const handleAddSection = () => {
    const trimmed = newSectionName.trim();
    if (!trimmed || sections.includes(trimmed)) return;
    setSections((prev) => [...prev, trimmed]);
    setActiveSection(trimmed);
    setNewSectionName('');
    setNamingSection(false);
  };

  const handleRenameSection = (oldName: string, nextName: string) => {
    if (sections.includes(nextName)) return;
    setSections((prev) => prev.map((s) => (s === oldName ? nextName : s)));
    setItemDrafts((prev) => prev.map((d) => (d.section === oldName ? { ...d, section: nextName } : d)));
    if (activeSection === oldName) setActiveSection(nextName);
  };

  const handleSectionSettings = (name: string, next: SectionSettings) => {
    setItemDrafts((prev) => prev.map((d) => (d.section === name ? { ...d, ...next } : d)));
  };

  const handleDeleteSection = async (name: string) => {
    const count = itemDraftsRef.current.filter((d) => d.section === name).length;
    if (count > 0) {
      const ok = await confirm({
        title: `Delete the "${name}" section?`,
        description: `Its ${count} ${count === 1 ? 'question stays' : 'questions stay'} on the checklist and moves to No section.`,
        confirmLabel: 'Delete section',
        cancelLabel: 'Keep it',
        variant: 'danger',
      });
      if (!ok) return;
    }
    const nextSections = sections.filter((s) => s !== name);
    setSections(nextSections);
    setItemDrafts((prev) => normalizeItemOrder(prev.map((d) => (d.section === name ? { ...d, section: null } : d)), nextSections));
    if (activeSection === name) setActiveSection(null);
  };

  const wouldExceedItemLimit = useCallback((count: number) => {
    if (itemDraftsRef.current.length + count <= MAX_CHECKLIST_ITEMS) return false;
    toast.error(`A checklist can have at most ${MAX_CHECKLIST_ITEMS} questions.`);
    return true;
  }, []);

  const handleDuplicateItem = useCallback((key: string) => {
    const original = itemDraftsRef.current.find((d) => d.key === key);
    if (!original || wouldExceedItemLimit(1)) return;
    const copy = cloneItemDraft(original);
    setItemDrafts((prev) => {
      const i = prev.findIndex((d) => d.key === key);
      if (i < 0) return prev;
      const next = [...prev];
      next.splice(i + 1, 0, copy);
      return next;
    });
    toast.success('Question duplicated');
    revealAfterRender(() => questionFieldOf(copy.key), true);
  }, [setItemDrafts, wouldExceedItemLimit]);

  const handleDuplicateSection = (name: string) => {
    const questionCount = itemDrafts.filter((d) => d.section === name).length;
    if (wouldExceedItemLimit(questionCount)) return;
    const copyName = copiedSectionName(name, sections);
    const nextSections = [...sections];
    nextSections.splice(sections.indexOf(name) + 1, 0, copyName);
    setSections(nextSections);
    setItemDrafts((prev) => normalizeItemOrder(
      [...prev, ...prev.filter((d) => d.section === name).map((d) => cloneItemDraft(d, { section: copyName }))],
      nextSections,
    ));
    setActiveSection(copyName);
    toast.success(`Duplicated "${name}" with ${questionCount} ${questionCount === 1 ? 'question' : 'questions'}`);
    revealAfterRender(() => document.querySelector<HTMLElement>(`[data-section-name="${window.CSS.escape(copyName)}"]`), false);
  };

  const moveSection = (name: string, direction: -1 | 1) => {
    const index = sections.indexOf(name);
    const swapIndex = index + direction;
    if (index < 0 || swapIndex < 0 || swapIndex >= sections.length) return;
    const nextSections = [...sections];
    [nextSections[index], nextSections[swapIndex]] = [nextSections[swapIndex], nextSections[index]];
    setSections(nextSections);
    setItemDrafts((prev) => normalizeItemOrder(prev, nextSections));
  };

  /** One place up or down; at the edge of a section it crosses into the next one. */
  const moveQuestion = (key: string, direction: -1 | 1) => setItemDrafts((prev) => {
    const index = prev.findIndex((d) => d.key === key);
    const moving = prev[index];
    const neighbour = prev[index + direction];
    if (!moving || !neighbour) return prev;
    if (neighbour.section !== moving.section) {
      return normalizeItemOrder(prev.map((d) => (d.key === key ? { ...d, section: neighbour.section, floor: neighbour.floor, sectionOwnerId: neighbour.sectionOwnerId } : d)), sections);
    }
    return arrayMove(prev, index, index + direction);
  });

  const handleDragStart = (event: DragStartEvent) => setActiveKey(event.active.id as string);

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveKey(null);
    const { active, over } = event;
    if (!over) return;
    const activeItemKey = active.id as string;
    const overId = over.id as string;
    if (activeItemKey === overId) return;

    const liveGroups: Record<SectionId, ItemDraft[]> = { ...groups };
    const sourceContainer = containerOrder.find((id) => liveGroups[id].some((d) => d.key === activeItemKey));
    if (!sourceContainer) return;

    const isOverAContainer = containerOrder.includes(overId);
    const targetContainer = isOverAContainer
      ? overId
      : containerOrder.find((id) => liveGroups[id].some((d) => d.key === overId));
    if (!targetContainer) return;

    if (sourceContainer === targetContainer) {
      const original = liveGroups[sourceContainer];
      const oldIndex = original.findIndex((d) => d.key === activeItemKey);
      const newIndex = isOverAContainer ? original.length - 1 : original.findIndex((d) => d.key === overId);
      liveGroups[sourceContainer] = arrayMove(original, oldIndex, newIndex < 0 ? original.length - 1 : newIndex);
    } else {
      const sourceItems = [...liveGroups[sourceContainer]];
      const activeIndex = sourceItems.findIndex((d) => d.key === activeItemKey);
      const [moved] = sourceItems.splice(activeIndex, 1);
      liveGroups[sourceContainer] = sourceItems;

      const targetItems = [...liveGroups[targetContainer]];
      const overIndex = isOverAContainer ? targetItems.length : targetItems.findIndex((d) => d.key === overId);
      targetItems.splice(overIndex < 0 ? targetItems.length : overIndex, 0, {
        ...moved,
        section: targetContainer === UNGROUPED ? null : targetContainer,
      });
      liveGroups[targetContainer] = targetItems;
    }

    setItemDrafts(containerOrder.flatMap((id) => liveGroups[id] ?? []));
  };

  const renderRow = useCallback((draft: ItemDraft) => phone ? (
    <QuestionPhoneRow
      key={draft.key}
      draft={draft}
      index={indexByKey.get(draft.key) ?? 0}
      problem={questionProblem(draft, validPersonIds)}
      onOpen={setEditingKey}
      className={enteringKeys.has(draft.key) ? 'view-enter' : undefined}
    />
  ) : (
    <QuestionRow
      key={draft.key}
      draft={draft}
      index={indexByKey.get(draft.key) ?? 0}
      onChange={onUpdateDraft}
      onRemove={onRemoveItem}
      onDuplicate={handleDuplicateItem}
      storeIds={storeIds}
      validPersonIds={validPersonIds}
      open={openKeys.has(draft.key)}
      onToggleOpen={toggleOpen}
      className={enteringKeys.has(draft.key) ? 'view-enter' : undefined}
    />
  ), [phone, indexByKey, onUpdateDraft, onRemoveItem, handleDuplicateItem, storeIds, validPersonIds, openKeys, toggleOpen, enteringKeys]);

  const editing = editingKey ? itemDrafts.find((d) => d.key === editingKey) : undefined;
  const editingIndex = editing ? indexByKey.get(editing.key) ?? 0 : 0;
  const unnamedCount = itemDrafts.reduce((n, d) => (d.label.trim() ? n : n + 1), 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 max-sm:hidden">
        <h3 className="t-card font-display font-bold text-text">
          Questions <span className="font-medium tabular-nums text-text-muted">{itemDrafts.length - unnamedCount}</span>
          {unnamedCount > 0 && <span className="t-meta font-medium text-danger"> · {unnamedCount} unnamed</span>}
        </h3>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onPreviewAll} className="rounded-full @3xl/questions:hidden">
            <Smartphone size={14} aria-hidden />
            Preview
          </Button>
          {itemDrafts.length > 1 && (
            <Button variant="ghost" size="sm" onClick={() => setOpenKeys(allOpen ? new Set() : new Set(itemDrafts.map((d) => d.key)))}>
              {allOpen ? 'Close all' : 'Open all'}
            </Button>
          )}
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveKey(null)}
      >
        <div className="flex flex-col gap-4">
          {(sections.length === 0 || groups[UNGROUPED].length > 0) && (
            <QuestionSection
              id={UNGROUPED}
              title="No section"
              items={groups[UNGROUPED]}
              otherSectionNames={sections}
              isActive={activeSection === null}
              onSelect={() => setActiveSection(null)}
              onAddQuestion={() => onAddQuestion(null)}
              renderRow={renderRow}
              bare={sections.length === 0}
              compact={phone}
            />
          )}
          {sections.map((name, i) => (
            <QuestionSection
              key={name}
              id={name}
              title={name}
              items={groups[name] ?? []}
              otherSectionNames={sections.filter((s) => s !== name)}
              isActive={activeSection === name}
              onSelect={() => setActiveSection(name)}
              onAddQuestion={() => onAddQuestion(name)}
              renderRow={renderRow}
              settings={sectionSettingsOf(itemDrafts, name)}
              storeIds={storeIds}
              compact={phone}
              actions={{
                rename: (next) => handleRenameSection(name, next),
                remove: () => void handleDeleteSection(name),
                duplicate: () => handleDuplicateSection(name),
                saveSettings: (next) => handleSectionSettings(name, next),
                moveUp: i > 0 ? () => moveSection(name, -1) : undefined,
                moveDown: i < sections.length - 1 ? () => moveSection(name, 1) : undefined,
              }}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDraft && (
            <div className="flex cursor-grabbing items-center gap-2 rounded-lg border border-primary-400 bg-surface px-3 py-2">
              <GripVertical size={14} className="shrink-0 text-text-light" />
              <span className="truncate text-sm font-display font-medium text-text">{activeDraft.label.trim() || 'Untitled question'}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {phone && !namingSection && (
        <div className="grid grid-cols-2 gap-2 pt-2">
          <Button variant="outline" className="rounded-full" onClick={() => onAddQuestion(sections.at(-1) ?? null)}>
            <Plus size={16} aria-hidden />
            Add question
          </Button>
          <Button variant="ghost" className="rounded-full" onClick={() => setNamingSection(true)}>Add section</Button>
        </div>
      )}
      {(!phone || namingSection) && <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Input
            autoFocus={phone}
            id="new-section-name"
            label="New section name"
            labelClassName="sr-only"
            containerClassName="min-w-0 flex-1"
            value={newSectionName}
            onChange={(e) => setNewSectionName(e.target.value)}
            maxLength={MAX_SECTION_NAME_LENGTH}
            onKeyDown={(e) => e.key === 'Enter' && handleAddSection()}
            placeholder="New section, e.g. Opening"
            className="h-11 rounded-lg px-3 text-sm font-display sm:h-10"
          />
          <Button variant="outline" onClick={handleAddSection} disabled={!newSectionName.trim() || isDuplicateSectionName} className="shrink-0 rounded-full px-4">
            <Plus size={14} aria-hidden />
            Add section
          </Button>
        </div>
        {isDuplicateSectionName && <span className="t-meta text-danger">You already have a section with that name.</span>}
      </div>}
      {editing && (
        <QuestionEditSheet
          draft={editing}
          index={editingIndex}
          problem={questionProblem(editing, validPersonIds)}
          storeIds={storeIds}
          validPersonIds={validPersonIds}
          onChange={onUpdateDraft}
          onDuplicate={handleDuplicateItem}
          onRemove={onRemoveItem}
          onMoveUp={editingIndex > 0 ? () => moveQuestion(editing.key, -1) : undefined}
          onMoveDown={editingIndex < itemDrafts.length - 1 ? () => moveQuestion(editing.key, 1) : undefined}
          onClose={() => setEditingKey(null)}
        />
      )}
      {!phone && sections.length > 0 && groups[UNGROUPED].length === 0 && (
        <Button variant="ghost" size="sm" onClick={() => onAddQuestion(null)} className="self-start">
          <Plus size={14} aria-hidden />
          Add a question with no section
        </Button>
      )}
    </div>
  );
};
