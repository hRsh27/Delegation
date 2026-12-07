CREATE TABLE `AccessRequest` (
	`id` varchar(191) NOT NULL,
	`email` varchar(191) NOT NULL,
	`firstName` varchar(191) NOT NULL,
	`lastName` varchar(191),
	`phone` varchar(191),
	`note` varchar(500),
	`passwordHash` varchar(191),
	`status` enum('PENDING','APPROVED','DECLINED') NOT NULL DEFAULT 'PENDING',
	`reviewedById` varchar(191),
	`reviewedAt` datetime,
	`reviewNote` varchar(191),
	`userId` varchar(191),
	`createdAt` datetime NOT NULL,
	`updatedAt` datetime NOT NULL,
	CONSTRAINT `AccessRequest_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `AccessRequest_status_createdAt_idx` ON `AccessRequest` (`status`,`createdAt`);
--> statement-breakpoint
CREATE INDEX `AccessRequest_email_status_idx` ON `AccessRequest` (`email`,`status`);
--> statement-breakpoint
ALTER TABLE `AccessRequest` ADD CONSTRAINT `AccessRequest_reviewedById_User_id_fk` FOREIGN KEY (`reviewedById`) REFERENCES `User`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `AccessRequest` ADD CONSTRAINT `AccessRequest_userId_User_id_fk` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE set null ON UPDATE no action;
