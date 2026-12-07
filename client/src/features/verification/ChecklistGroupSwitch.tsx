import type { ReactNode } from 'react';
import { CalendarDays, Flag } from 'lucide-react';
import { Segmented } from '../../components';
import type { GroupBy } from './verificationModel';

const OPTIONS: { value: GroupBy; label: string; icon: ReactNode }[] = [
  { value: 'date', label: 'By date', icon: <CalendarDays size={13} aria-hidden /> },
  { value: 'status', label: 'By status', icon: <Flag size={13} aria-hidden /> },
];

export const ChecklistGroupSwitch = ({ value, onChange }: { value: GroupBy; onChange: (value: GroupBy) => void }) => (
  <Segmented className="max-sm:w-full max-sm:[&>button]:flex-1" label="Group checklists" options={OPTIONS} value={value} onChange={onChange} />
);
