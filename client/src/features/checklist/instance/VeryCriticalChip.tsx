import { Siren } from 'lucide-react';
import { IconChip } from '../../../components';

/** Marks store and shutter work that Admin and PC see first. */
export const VeryCriticalChip = ({ className }: { className?: string }) => (
  <IconChip icon={Siren} tone="bg-priority-critical" label="Very critical" title="Store and shutter work, always on top" className={className} />
);
