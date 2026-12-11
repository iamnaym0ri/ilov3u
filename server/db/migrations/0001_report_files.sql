-- Phase 6a: a report's files (ACCOUNTS.md section 6). Each reported file is sealed again on the
-- reporter's phone under a key that travels only inside the sealed report, and stored at
-- reports/<id>; scripts/moderation/ fetches and opens it.
CREATE TABLE "report_files" (
	"id" text PRIMARY KEY NOT NULL,
	"report_id" uuid,
	"uploader_id" uuid NOT NULL,
	"size" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "report_files_report" ON "report_files" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "report_files_uploader" ON "report_files" USING btree ("uploader_id","created_at");