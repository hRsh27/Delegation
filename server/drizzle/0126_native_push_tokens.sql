CREATE TABLE `NativePushToken` (
	`id` varchar(191) NOT NULL,
	`userId` varchar(191) NOT NULL,
	`platform` enum('ANDROID','IOS') NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`token` text NOT NULL,
	`createdAt` datetime NOT NULL,
	`lastUsedAt` datetime,
	CONSTRAINT `NativePushToken_id` PRIMARY KEY(`id`),
	CONSTRAINT `NativePushToken_tokenHash_key` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
ALTER TABLE `NativePushToken` ADD CONSTRAINT `NativePushToken_userId_User_id_fk` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX `NativePushToken_userId_idx` ON `NativePushToken` (`userId`);
