CREATE TABLE `push_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `push_subscriptions_endpoint_unique` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
ALTER TABLE `companies` ADD `pix_key` text;--> statement-breakpoint
ALTER TABLE `driver_locations` ADD `accuracy` real;--> statement-breakpoint
ALTER TABLE `orders` ADD `lat` real;--> statement-breakpoint
ALTER TABLE `orders` ADD `lng` real;--> statement-breakpoint
ALTER TABLE `orders` ADD `tracking_token` text;--> statement-breakpoint
UPDATE `orders` SET `tracking_token` = lower(hex(randomblob(16))) WHERE `tracking_token` IS NULL;
