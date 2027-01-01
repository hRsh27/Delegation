import { FormGroup, ToggleField } from '../../components/form';
import { useChimeMuted } from '../../lib/notificationChime';
import { useAlarmMuted } from '../checklist/instance/useAlarmTone';
import { usePushDevice } from './usePushDevice';

/** The three switches that decide what this device shows and sounds. */
export const DeviceAlertSwitches = ({ title }: { title: string }) => {
  const push = usePushDevice();
  const [alarmMuted, setAlarmMuted] = useAlarmMuted();
  const [chimeMuted, setChimeMuted] = useChimeMuted();
  return (
    <FormGroup title={title}>
      <ToggleField id="side-alerts" label="Alerts" description="Also when the app is closed" checked={push.onDevice ?? false} disabled={!push.canChange} onChange={(on) => void push.toggle(on)} />
      <ToggleField id="side-alarm" label="Alarm sound" checked={!alarmMuted} onChange={(on) => setAlarmMuted(!on)} />
      <ToggleField id="side-chime" label="Pop-up sound" checked={!chimeMuted} onChange={(on) => setChimeMuted(!on)} />
    </FormGroup>
  );
};
