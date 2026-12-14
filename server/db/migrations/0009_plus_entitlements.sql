CREATE TABLE "entitlements" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"product" text,
	"store" text,
	"sandbox" boolean DEFAULT false NOT NULL,
	"period_type" text,
	"expires_at" timestamp with time zone,
	"grace_until" timestamp with time zone,
	"will_renew" boolean DEFAULT false NOT NULL,
	"billing_issue_at" timestamp with time zone,
	"original_transaction_id" text,
	"trial_reminded_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "revenuecat_events" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"type" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "revenuecat_events_user" ON "revenuecat_events" USING btree ("user_id");--> statement-breakpoint
-- lists/83 (#408): plus. Two new tables with row-level security like every other (0002_lock_data_api.sql);
-- nothing here deletes or rewrites a row.
ALTER TABLE "entitlements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "revenuecat_events" ENABLE ROW LEVEL SECURITY;
