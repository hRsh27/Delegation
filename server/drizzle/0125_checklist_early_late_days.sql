ALTER TABLE `ChecklistDefinition` ADD `earlyDays` int NOT NULL DEFAULT 3;
--> statement-breakpoint
ALTER TABLE `ChecklistDefinition` ADD `lateDays` int NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `ChecklistInstance` ADD `earlyDays` int NOT NULL DEFAULT 3;
--> statement-breakpoint
ALTER TABLE `ChecklistInstance` ADD `lateDays` int NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `ChecklistInstance` ADD `dueNoticeDaysLeft` int;
