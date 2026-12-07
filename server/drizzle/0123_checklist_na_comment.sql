ALTER TABLE `Department` ADD `checklistNaCommentRequired` boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE `Store` ADD `checklistNaAllowed` boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE `Store` ADD `checklistNaCommentRequired` boolean NOT NULL DEFAULT true;
--> statement-breakpoint
ALTER TABLE `ChecklistInstanceItem` ADD `naCommentRequired` boolean NOT NULL DEFAULT true;
