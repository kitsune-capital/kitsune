CREATE TABLE `puzzle_claims` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `x_handle` text NOT NULL,
  `wallet_address` text NOT NULL,
  `tasks_done` text DEFAULT '[]' NOT NULL,
  `project_reply_url` text DEFAULT '' NOT NULL,
  `owner_reply_url` text DEFAULT '' NOT NULL,
  `puzzles_solved` integer DEFAULT 0 NOT NULL,
  `created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `puzzle_claims_wallet_address_unique` ON `puzzle_claims` (`wallet_address`);
--> statement-breakpoint
CREATE TABLE `tasks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key` text NOT NULL,
  `label` text NOT NULL,
  `cta` text DEFAULT 'Open' NOT NULL,
  `href` text NOT NULL,
  `sort_order` integer DEFAULT 0 NOT NULL,
  `enabled` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tasks_key_unique` ON `tasks` (`key`);
--> statement-breakpoint
CREATE TABLE `puzzles` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `prompt` text NOT NULL,
  `hint` text DEFAULT '' NOT NULL,
  `answer` text NOT NULL,
  `sort_order` integer DEFAULT 0 NOT NULL,
  `enabled` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `site_settings` (
  `key` text PRIMARY KEY NOT NULL,
  `value` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `gtd_applications` ADD COLUMN `tasks_done` text DEFAULT '[]' NOT NULL;
