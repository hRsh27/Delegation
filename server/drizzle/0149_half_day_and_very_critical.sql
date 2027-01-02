-- Leave or a holiday can be for half a day: the half before the split time, or the half after it.
ALTER TABLE `PersonLeave` ADD `dayPart` enum('FULL','FIRST_HALF','SECOND_HALF') NOT NULL DEFAULT 'FULL';
--> statement-breakpoint
ALTER TABLE `Holiday` ADD `dayPart` enum('FULL','FIRST_HALF','SECOND_HALF') NOT NULL DEFAULT 'FULL';
--> statement-breakpoint
ALTER TABLE `Settings` ADD `halfDayTime` varchar(5) NOT NULL DEFAULT '14:00';
--> statement-breakpoint
ALTER TABLE `ChecklistDefinition` ADD `isVeryCritical` boolean NOT NULL DEFAULT false;
--> statement-breakpoint
-- Every store and shutter checklist starts out very critical; Admin or PC can switch any of them off. Audits are left out.
UPDATE `ChecklistDefinition` SET `isVeryCritical` = true
WHERE `deletedAt` IS NULL AND `scoringMode` = 'RULE' AND (`name` LIKE '%shutter%' OR (`name` LIKE '%store%' AND `name` NOT LIKE '%restore%'));
