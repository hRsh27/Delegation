CREATE TABLE `PushKey` (
	`id` varchar(32) NOT NULL,
	`publicKey` varchar(191) NOT NULL,
	`privateKey` varchar(191) NOT NULL,
	`createdAt` datetime NOT NULL,
	CONSTRAINT `PushKey_id` PRIMARY KEY(`id`)
);
