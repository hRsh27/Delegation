import { SlidingTabs } from '../../../components/slidingTabs';
import { ASSIGNMENT_OPTIONS, FRONT_LINE_OPTIONS } from './assignmentOptions';

interface AssignmentModeToggleProps {
  mode: 'MANUAL' | 'AUTO';
  onChange: (mode: 'MANUAL' | 'AUTO') => void;
  frontLine?: boolean;
}

export const AssignmentModeToggle = ({ mode, onChange, frontLine = false }: AssignmentModeToggleProps) => (
  <SlidingTabs
    label="How to send it"
    pressed
    fill
    size="sm"
    value={mode}
    options={(frontLine ? FRONT_LINE_OPTIONS : ASSIGNMENT_OPTIONS).map(({ value, label, icon }) => ({ value, label, icon }))}
    onChange={onChange}
  />
);
