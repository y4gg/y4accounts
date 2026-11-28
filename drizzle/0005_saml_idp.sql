CREATE TABLE "saml_idp_seen_request" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"sp_id" text NOT NULL,
	"request_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "saml_idp_seen_request_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE INDEX "saml_idp_seen_request_expires_at_idx" ON "saml_idp_seen_request" USING btree ("expires_at");