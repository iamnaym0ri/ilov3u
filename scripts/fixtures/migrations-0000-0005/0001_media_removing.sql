ALTER TABLE "media_objects" ADD COLUMN "removing_at" timestamp with time zone;--> statement-breakpoint
-- Phase 4c (QC F2): the plain signature setting is gone, in every space; names live in the sealed profile item.
DELETE FROM "settings" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "key" LIKE 'signature:%';
