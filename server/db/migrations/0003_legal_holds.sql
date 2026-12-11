CREATE TABLE "held_items" (
	"hold_id" uuid NOT NULL,
	"space_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"version" integer NOT NULL,
	"author_user_id" uuid NOT NULL,
	"author_device_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"padded_size" integer,
	"ciphertext" text NOT NULL,
	"commitment" text,
	"visible_at" timestamp with time zone,
	"view_once" boolean DEFAULT false NOT NULL,
	"files" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"held_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "held_items_hold_id_space_id_id_pk" PRIMARY KEY("hold_id","space_id","id")
);
--> statement-breakpoint
CREATE TABLE "legal_holds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid,
	"user_id" uuid,
	"report_id" uuid,
	"reason" text NOT NULL,
	"placed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"keep_until" timestamp with time zone NOT NULL,
	"released_at" timestamp with time zone,
	"purged_at" timestamp with time zone,
	CONSTRAINT "legal_holds_target" CHECK ("legal_holds"."space_id" is not null or "legal_holds"."user_id" is not null)
);
--> statement-breakpoint
ALTER TABLE "invites" ADD COLUMN "review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "held_items" ADD CONSTRAINT "held_items_hold_id_legal_holds_id_fk" FOREIGN KEY ("hold_id") REFERENCES "public"."legal_holds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_holds" ADD CONSTRAINT "legal_holds_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "legal_holds_space" ON "legal_holds" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "legal_holds_user" ON "legal_holds" USING btree ("user_id");--> statement-breakpoint
-- Phase 6b: as 0002, nothing but the server reads or writes these (row-level security on, no policy).
ALTER TABLE "legal_holds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "held_items" ENABLE ROW LEVEL SECURITY;
