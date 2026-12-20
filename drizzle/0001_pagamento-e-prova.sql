ALTER TABLE `orders` ADD `payment_status` text DEFAULT 'Pendente' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_method` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `proof_code` text;