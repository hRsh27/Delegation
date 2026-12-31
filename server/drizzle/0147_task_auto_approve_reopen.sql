ALTER TABLE `Settings` ADD `taskAutoApproveHours` int DEFAULT 24 NOT NULL;
--> statement-breakpoint
-- Automatic closing that was turned off stays off for delegations too.
UPDATE `Settings` SET `taskAutoApproveHours` = 0 WHERE `autoCloseDays` = 0;
--> statement-breakpoint
ALTER TABLE `Task` ADD `raiserComplaint` text;
--> statement-breakpoint
-- Delegations already waiting keep the closing time they had, so the shorter wait does not approve them all at once.
UPDATE `Task` SET `autoCloseFrom` = DATE_ADD(
	GREATEST(COALESCE(`submittedAt`, `updatedAt`), COALESCE(`autoCloseFrom`, `submittedAt`, `updatedAt`)),
	INTERVAL (SELECT COALESCE(MAX(`autoCloseDays`), 3) * 24 - 24 FROM `Settings`) HOUR
)
WHERE `status` = 'pending_approval' AND `deletedAt` IS NULL AND EXISTS (SELECT 1 FROM `Settings` WHERE `autoCloseDays` > 1);
