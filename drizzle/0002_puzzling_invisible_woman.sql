ALTER TABLE "conversations" ADD COLUMN "summary_message_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memory" ADD COLUMN "priority" integer DEFAULT 1 NOT NULL;