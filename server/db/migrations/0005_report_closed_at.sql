ALTER TABLE "reports" ADD COLUMN "closed_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "reports_closed" ON "reports" USING btree ("closed_at");