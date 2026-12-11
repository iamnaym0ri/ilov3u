-- Phase 5d (QC phase 5, F2 and F5).
-- F5: each person's day bundle and drawer keep no time of day: the day is all the drawer needs
-- (both rows go after 7 days, server/lib/sweeps.js).
ALTER TABLE "days" DROP COLUMN "generated_at";--> statement-breakpoint
ALTER TABLE "drawers" DROP COLUMN "opened_at";--> statement-breakpoint
-- F2: no plain birthday or name. A birthday is a field of the person's sealed profile item, as their
-- name and picture already are; the dormant `birthdays` and `public_profile` settings go, wherever
-- anything ever wrote them (scoped by space, as every statement on a space's data is).
DELETE FROM "settings" WHERE "key" IN ('birthdays', 'public_profile') AND "space_id" IN (SELECT "id" FROM "spaces");
