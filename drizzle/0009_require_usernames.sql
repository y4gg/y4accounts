ALTER TABLE "user" ALTER COLUMN "username" SET DEFAULT 'user_' || left(replace(gen_random_uuid()::text, '-', ''), 25);
--> statement-breakpoint
UPDATE "user" SET "username" = DEFAULT WHERE "username" IS NULL;
--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "username" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "username_locked" boolean DEFAULT false NOT NULL;
