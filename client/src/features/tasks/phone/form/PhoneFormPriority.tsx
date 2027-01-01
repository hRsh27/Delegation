import type { Task } from '../../../../api/task';
import { TaskPriorityChipPicker } from '../../TaskPriorityChipPicker';
import { RowGroup } from '../../../../components/form';

export const PhoneFormPriority = ({ value, onChange, disabled }: { value: Task['priority']; onChange: (value: Task['priority']) => void; disabled?: boolean }) => (
  <RowGroup>
    <div className="flex flex-col gap-2 pt-3 pr-4 pb-4">
      <span className="text-sm text-text-muted">Priority</span>
      <TaskPriorityChipPicker value={value} onChange={onChange} disabled={disabled} fullWidth />
    </div>
  </RowGroup>
);
