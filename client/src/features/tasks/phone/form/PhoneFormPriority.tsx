import type { Task } from '../../../../api/task';
import { TaskPriorityChipPicker } from '../../TaskPriorityChipPicker';
import { PhoneFormGroup } from './PhoneFormRow';

export const PhoneFormPriority = ({ value, onChange, disabled }: { value: Task['priority']; onChange: (value: Task['priority']) => void; disabled?: boolean }) => (
  <PhoneFormGroup>
    <div className="flex flex-col gap-2 pt-3 pr-4 pb-4">
      <span className="text-sm text-text-muted">Priority</span>
      <TaskPriorityChipPicker value={value} onChange={onChange} disabled={disabled} fullWidth />
    </div>
  </PhoneFormGroup>
);
