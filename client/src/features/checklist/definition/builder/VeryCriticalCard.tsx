import { Siren } from 'lucide-react';
import { BuilderSection } from './BuilderSection';
import { SettingSwitch } from './SettingRow';

interface VeryCriticalCardProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  tone: string;
}

/** Store and shutter work that Admin and PC must see before anything else. */
export const VeryCriticalCard = ({ checked, onChange, tone }: VeryCriticalCardProps) => (
  <BuilderSection title="Importance" icon={Siren} tone={tone}>
    <div className="-my-3">
      <SettingSwitch
        id="schedule-very-critical"
        label="Very critical"
        hint={checked ? 'Always on top for Admin and PC, and every PC is told when it is late.' : 'For work the store cannot open or close without, such as the shutter.'}
        checked={checked}
        onChange={onChange}
      />
    </div>
  </BuilderSection>
);
