ALTER TABLE "daily_usage" ADD COLUMN "chart" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "daily_usage" ADD COLUMN "compat" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "daily_usage" ADD COLUMN "voice" integer DEFAULT 0 NOT NULL;