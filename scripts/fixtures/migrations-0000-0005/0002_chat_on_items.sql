DROP TABLE "chat_messages" CASCADE;--> statement-breakpoint
DROP TABLE "chat_reactions" CASCADE;--> statement-breakpoint
DROP TABLE "chat_reads" CASCADE;--> statement-breakpoint
DROP TABLE "chat_stickers" CASCADE;--> statement-breakpoint
DROP TABLE "memories" CASCADE;--> statement-breakpoint
-- Phase 5a: the plain chat's presence and typing, and play together's "who's here", were kv documents;
-- presence is Ably's now (and play together's heartbeat lives in the server's memory).
DELETE FROM "kv" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND ("key" LIKE 'chat:presence:%' OR "key" LIKE 'chat:typing:%' OR "key" LIKE 'duo:here:%');
