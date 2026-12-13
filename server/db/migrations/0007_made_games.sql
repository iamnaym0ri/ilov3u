-- Phase 7b: the made-for-each-other games and the two redesigns. Data only; no schema change.
-- The plain quizzes (questions, choices and answers in kv rows, routes/quizzes.js) are gone: a quiz
-- is now a sealed `play` item and a match (shared/duo/quizzes.js).
DELETE FROM "kv" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "key" LIKE 'quiz:%';--> statement-breakpoint
-- "us, in pieces": the plain list of photos and their captions (routes/gamesPastime.js) is gone; a
-- photo puzzle is a sealed `play` item (its photo sealed media, its caption inside) and a match.
DELETE FROM "settings" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "key" = 'games.pastime.slidePhotos';--> statement-breakpoint
-- The secret word's plays kept colours per place; the redesign keeps only each guess's plant
-- (blooms, seeds, the bee). The words set ahead (their tags and keys) stay.
UPDATE "game_progress" SET "data" = "data" - 'plays' WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "game" = 'secret-word';--> statement-breakpoint
-- Whisper grid is a new game (a 4×6 garden of pairs): the old 5×5 boards can't be played on.
DELETE FROM "duo_matches" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "game" = 'whisper-grid';
