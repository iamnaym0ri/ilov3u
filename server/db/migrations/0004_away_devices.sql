-- Phase 6c (ENCRYPTION.md §12.4): when a member's commit took a device out of its space's group for
-- being away 30 days. It stays signed in and rejoins as itself.
ALTER TABLE "devices" ADD COLUMN "away_at" timestamp with time zone;