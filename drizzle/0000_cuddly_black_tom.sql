CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`study` text NOT NULL,
	`email` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `studies` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`payload` text NOT NULL,
	`revision` integer NOT NULL
);
