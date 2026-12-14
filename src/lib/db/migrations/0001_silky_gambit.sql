ALTER TABLE `materials` ADD `regulation_status` text DEFAULT 'official_2026' NOT NULL;--> statement-breakpoint
ALTER TABLE `materials` ADD `source_citation` text;--> statement-breakpoint
ALTER TABLE `materials` ADD `order_index` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `question_explanations` ADD `structured_json` text;--> statement-breakpoint
ALTER TABLE `question_options` ADD `media_id` text REFERENCES question_media(id);--> statement-breakpoint
ALTER TABLE `questions` ADD `render_mode` text DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE `questions` ADD `render_payload_json` text;--> statement-breakpoint
ALTER TABLE `questions` ADD `case_group_code` text;--> statement-breakpoint
ALTER TABLE `questions` ADD `tags_json` text;--> statement-breakpoint
ALTER TABLE `exam_packages` ADD `passing_grade_config_json` text;--> statement-breakpoint
ALTER TABLE `exam_packages` ADD `regulation_status` text DEFAULT 'official_2026' NOT NULL;--> statement-breakpoint
ALTER TABLE `exam_packages` ADD `shuffle_questions` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `exam_packages` ADD `shuffle_options` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `exam_sessions` ADD `question_order_json` text;