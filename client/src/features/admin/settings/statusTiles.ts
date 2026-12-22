import { Bell, Clock, Construction, KeyRound, Radio, type LucideIcon } from 'lucide-react';
import type { SectionKey } from './schema';

export interface StatusTile {
  key: string;
  label: string;
  /** Short state word, e.g. "On" or "Live". */
  state: string;
  on: boolean;
  /** Red when off is the risky state, e.g. the app is down for maintenance. */
  alert?: boolean;
  icon: LucideIcon;
  section: SectionKey;
}

interface SavedFlags {
  maintenanceMode: boolean;
  requireAdminLoginCode: boolean;
  notifyChecklistOverdueReminders: boolean;
  notifyTaskDeadlineReminders: boolean;
}

export const statusTiles = (settings: SavedFlags, isAdmin: boolean): StatusTile[] => {
  const onOff = (on: boolean) => (on ? 'On' : 'Off');
  const tiles: (StatusTile | false)[] = [
    isAdmin && {
      key: 'app', label: 'App', icon: settings.maintenanceMode ? Construction : Radio, section: 'system',
      on: !settings.maintenanceMode, alert: settings.maintenanceMode, state: settings.maintenanceMode ? 'Maintenance' : 'Live',
    },
    isAdmin && { key: 'code', label: 'Admin email code', icon: KeyRound, section: 'security', on: settings.requireAdminLoginCode, state: onOff(settings.requireAdminLoginCode) },
    { key: 'checklist', label: 'Checklist reminders', icon: Bell, section: 'notifications', on: settings.notifyChecklistOverdueReminders, state: onOff(settings.notifyChecklistOverdueReminders) },
    { key: 'delegation', label: 'Delegation reminders', icon: Clock, section: 'notifications', on: settings.notifyTaskDeadlineReminders, state: onOff(settings.notifyTaskDeadlineReminders) },
  ];
  return tiles.filter((tile): tile is StatusTile => !!tile);
};
