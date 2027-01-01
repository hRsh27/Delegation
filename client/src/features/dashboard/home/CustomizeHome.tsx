import { DndContext, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Modal } from '../../../components';
import { Switch } from '../../../components/switch';
import { haptic } from '../../../lib/haptics';
import { HOME_SECTION_LABEL, type HomeSectionId } from '../homeLayout';

interface SectionLineProps {
  id: HomeSectionId;
  visible: boolean;
  onChange: (visible: boolean) => void;
}

const SectionLine = ({ id, visible, onChange }: SectionLineProps) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const label = HOME_SECTION_LABEL[id];
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('flex min-h-13 items-center gap-1 bg-surface', isDragging && 'relative z-10 rounded-lg bg-surface-hover')}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Move ${label}`}
        className="-ml-2 flex min-h-11 min-w-0 flex-1 cursor-grab items-center gap-3 rounded-lg px-2 text-left text-base text-text outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-primary-500/40 active:cursor-grabbing sm:text-sm"
      >
        <GripVertical size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
        {label}
      </button>
      <Switch checked={visible} onChange={onChange} aria-label={`Show ${label}`} />
    </li>
  );
};

interface CustomizeHomeProps {
  open: boolean;
  /** In the order they show. */
  sections: readonly HomeSectionId[];
  isHidden: (id: HomeSectionId) => boolean;
  onChange: (id: HomeSectionId, visible: boolean) => void;
  onMove: (id: HomeSectionId, over: HomeSectionId) => void;
  onClose: () => void;
}

/** Turns the parts of Home on or off and puts them in order. Kept on this device. */
export const CustomizeHome = ({ open, sections, isHidden, onChange, onMove, onClose }: CustomizeHomeProps) => {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const drop = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(active.id as HomeSectionId, over.id as HomeSectionId);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change what shows here"
      description="Hold a line and drag it to move it."
      closeButtonClassName="max-sm:sr-only max-sm:focus-visible:not-sr-only"
      headerClassName="border-b-0 pb-2"
      bodyClassName="py-0"
      footerClassName="border-t-0"
      footer={<Button onClick={onClose} className="font-display max-sm:h-11 max-sm:w-full max-sm:text-base">Done</Button>}
    >
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={() => haptic('tap')} onDragEnd={drop}>
        <SortableContext items={[...sections]} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col divide-y divide-border/50">
            {sections.map((id) => <SectionLine key={id} id={id} visible={!isHidden(id)} onChange={(visible) => onChange(id, visible)} />)}
          </ul>
        </SortableContext>
      </DndContext>
    </Modal>
  );
};
