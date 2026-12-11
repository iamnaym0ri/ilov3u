-- The moderation tool's database role (an owner step, once, after the first deploy's migrations; see
-- docs/deploy.md, "Supabase"). scripts/moderation/fetch.mjs reads a report, its files' rows and the
-- sealed copies of its items (and, under a legal hold, the held copies; phase 6b), and nothing else:
-- this role can only SELECT those five tables, and of sealed_items only the rows a report names
-- (phase 6d). Every table has row-level security on (migrations 0002 and 0003), so each of them also
-- gets a read policy for this role alone. The files themselves come through the ops route's short
-- links (POST /api/admin/reports/:id/files), so the storage's service-role key stays on the server. Holds are placed and lifted
-- with the ops key (POST /api/admin/holds), never by this role. Run it in the project's SQL editor; then give the role a password in a statement
-- of your own (it is never written in a file).
CREATE ROLE ilov3u_moderator LOGIN NOINHERIT;
GRANT USAGE ON SCHEMA public TO ilov3u_moderator;
GRANT SELECT ON public.reports, public.report_files, public.sealed_items, public.legal_holds, public.held_items TO ilov3u_moderator;
CREATE POLICY moderator_reads ON public.reports FOR SELECT TO ilov3u_moderator USING (true);
CREATE POLICY moderator_reads ON public.report_files FOR SELECT TO ilov3u_moderator USING (true);
-- Sealed items: only the ones a report names (QC6 F7), never the rest of any space's metadata.
CREATE POLICY moderator_reads ON public.sealed_items FOR SELECT TO ilov3u_moderator USING (
  EXISTS (SELECT 1 FROM public.reports r WHERE r.space_id = sealed_items.space_id AND r.item_ids ? sealed_items.id::text)
);
CREATE POLICY moderator_reads ON public.legal_holds FOR SELECT TO ilov3u_moderator USING (true);
CREATE POLICY moderator_reads ON public.held_items FOR SELECT TO ilov3u_moderator USING (true);
