import { StatusBadge } from '../../../../components';
import { ARROW_ICON, signOf, type Sign } from '../analyticsDisplay';

const VARIANT: Record<Sign, 'success' | 'critical' | 'neutral'> = { up: 'success', down: 'critical', flat: 'neutral' };

export const DeltaChip = ({ delta }: { delta: number | null }) => {
  if (delta === null) return null;
  const sign = signOf(delta);
  return (
    <StatusBadge
      variant={VARIANT[sign]}
      icon={ARROW_ICON[sign]}
      label={sign === 'flat' ? 'No change' : `${Math.abs(delta)} pts`}
      title="Compared with the period before"
    />
  );
};
