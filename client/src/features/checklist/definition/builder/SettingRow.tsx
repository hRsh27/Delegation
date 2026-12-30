import type { ReactNode } from 'react';
import { SmoothShow, Switch } from '../../../../components';
import { cn } from '@/lib/utils';

const LABEL = 'flex items-center gap-1.5 text-sm font-display font-semibold text-text';
const HINT = 't-meta text-text-muted';

export const SettingList = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('@container', className)}>
    <div className="flex flex-col divide-y divide-border/60">{children}</div>
  </div>
);

/** Settings that come and go with another one, inside a `SettingList`. */
export const SettingShow = ({ show, children }: { show: boolean; children: ReactNode }) => (
  <SmoothShow show={show}><div className="flex flex-col divide-y divide-border/60">{children}</div></SmoothShow>
);

interface SettingRowProps {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

export const SettingRow = ({ label, hint, children }: SettingRowProps) => (
  <div className="flex flex-col gap-2 py-3 @md:grid @md:grid-cols-[6.5rem_minmax(0,1fr)] @md:items-start @md:gap-4">
    <div className="flex min-w-0 flex-col gap-0.5 @md:min-h-8 @md:justify-center">
      <span className={LABEL}>{label}</span>
      {hint && <span className={HINT}>{hint}</span>}
    </div>
    <div className="flex min-w-0 flex-col items-start gap-2">{children}</div>
  </div>
);

export const SettingBlock = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-3 py-3">{children}</div>;

interface SettingSwitchProps {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const SettingSwitch = ({ id, label, hint, checked, onChange }: SettingSwitchProps) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5">
      <span className={LABEL}>{label}</span>
      <span className={HINT}>{hint}</span>
    </label>
    <Switch id={id} checked={checked} onChange={onChange} />
  </div>
);
