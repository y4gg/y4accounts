CREATE TABLE "auth_rate_limit_bucket" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "auth_rate_limit_bucket_expires_at_idx" ON "auth_rate_limit_bucket" USING btree ("expires_at");