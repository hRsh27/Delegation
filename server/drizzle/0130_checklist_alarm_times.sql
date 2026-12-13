-- The times of day checklist alarms ring, set by an admin in Settings. Was fixed at 11 AM and 4 PM.
ALTER TABLE `Settings` ADD `checklistAlarmTimes` json NOT NULL DEFAULT ('["11:00","16:00"]');
