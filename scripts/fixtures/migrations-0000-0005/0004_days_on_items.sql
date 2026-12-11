-- Phase 5c: each person's check-ins (moods), status and preferences (person_state) are sealed `mood`
-- and `status` items, "together since" and the next meeting were already sealed `together` and
-- `meeting` items (4b), and the day's feeling travels inside the check-in. Their plain tables and
-- settings go. The app-written day bundle is kept per person (decision M9): its rows are rebuilt on
-- demand, so the old per-space ones are simply emptied.
DROP TABLE "moods" CASCADE;--> statement-breakpoint
DROP TABLE "person_state" CASCADE;--> statement-breakpoint
DELETE FROM "days" WHERE "space_id" IN (SELECT "id" FROM "spaces");--> statement-breakpoint
ALTER TABLE "days" DROP CONSTRAINT "days_space_id_day_pk";--> statement-breakpoint
ALTER TABLE "days" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "days" ADD CONSTRAINT "days_space_id_user_id_day_pk" PRIMARY KEY("space_id","user_id","day");--> statement-breakpoint
ALTER TABLE "days" ADD CONSTRAINT "days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
DELETE FROM "settings" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND ("key" IN ('together_since', 'next_meeting', 'address_overrides') OR "key" LIKE 'daily_feeling:%');--> statement-breakpoint
DELETE FROM "kv" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "key" LIKE 'daily_feeling:%';
