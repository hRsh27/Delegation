ALTER TABLE `PersonLeave` MODIFY COLUMN `status` enum('PENDING','PENDING_FINAL','APPROVED','DECLINED') NOT NULL DEFAULT 'APPROVED';
--> statement-breakpoint
ALTER TABLE `PersonLeave` ADD `hodApprovedBy` varchar(191);
--> statement-breakpoint
ALTER TABLE `PersonLeave` ADD `hodApprovedAt` datetime;
