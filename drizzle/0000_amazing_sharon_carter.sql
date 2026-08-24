CREATE TABLE `drug_detail_cache` (
	`cache_key` text PRIMARY KEY NOT NULL,
	`query` text NOT NULL,
	`section_key` text NOT NULL,
	`language` text NOT NULL,
	`audience` text NOT NULL,
	`markdown` text NOT NULL,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`sources_json` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_drug_detail_cache_expires_at` ON `drug_detail_cache` (`expires_at`);