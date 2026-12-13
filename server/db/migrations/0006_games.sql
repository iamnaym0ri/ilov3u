CREATE TABLE "game_progress" (
	"space_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"game" text NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_progress_space_id_user_id_game_pk" PRIMARY KEY("space_id","user_id","game")
);
--> statement-breakpoint
CREATE TABLE "game_stats" (
	"game" text NOT NULL,
	"week" date NOT NULL,
	"plays" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "game_stats_game_week_pk" PRIMARY KEY("game","week")
);
--> statement-breakpoint
ALTER TABLE "duo_matches" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "duo_matches" ADD COLUMN "reminded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "game_progress" ADD CONSTRAINT "game_progress_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_progress" ADD CONSTRAINT "game_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Phase 7a: the two new tables get row-level security like every other (0002_lock_data_api.sql);
-- the default privileges set there keep Supabase's Data API roles off them.
ALTER TABLE "game_progress" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "game_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- A live match's 7 days start from its latest move (MIGRATION-MAP decision 8).
UPDATE "duo_matches" SET "expires_at" = "updated_at" + interval '7 days' WHERE "space_id" IN (SELECT "id" FROM "spaces") AND "status" = 'active';--> statement-breakpoint
-- The games' old kv rows go (phase 7a): play together's invite marks, the luck shelf's per-person
-- state, the hub's "played" marks and the secret word's plain queues and plays. game_progress
-- replaces them; nothing was in production yet.
DELETE FROM "kv" WHERE "space_id" IN (SELECT "id" FROM "spaces") AND ("key" LIKE 'duo:%' OR "key" LIKE 'games-luck:%' OR "key" LIKE 'play:played:%' OR "key" LIKE 'games.secret-word.%');
