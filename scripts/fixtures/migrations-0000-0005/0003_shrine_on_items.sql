DROP TABLE "artwork_notes" CASCADE;--> statement-breakpoint
DROP TABLE "artworks" CASCADE;--> statement-breakpoint
DROP TABLE "chat_prefs" CASCADE;--> statement-breakpoint
DROP TABLE "songs" CASCADE;--> statement-breakpoint
-- Phase 5b: the home's words and photos (home_content), what each of them had heard and seen there
-- (home_seen:<user id>) and the chat's shared look (chat_look) were plain settings; the shrine and each
-- person's chat look are sealed items now. Pinned doodles were a list in each person's prefs.
DELETE FROM "settings" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND ("key" = 'home_content' OR "key" LIKE 'home_seen:%' OR "key" = 'chat_look');--> statement-breakpoint
UPDATE "person_state" SET "prefs" = "prefs" - 'pins' WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "prefs" ? 'pins';
