ALTER TABLE `gtd_applications` ADD COLUMN `project_reply_url` text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE `gtd_applications` ADD COLUMN `owner_reply_url` text DEFAULT '' NOT NULL;
