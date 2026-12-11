// The moderation role's reach over sealed items (QC6 F7; server/db/roles/moderator.sql), checked
// the same way on PGlite (test-migrations-fold.mjs) and real PostgreSQL (npm run test:pg): two
// spaces with sealed items, one report naming one item of one space. As ilov3u_moderator only that
// item reads; as the owner every row does. `sql(text)` runs a statement and gives its rows.
import assert from "node:assert/strict";

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export async function checkModeratorPolicy(sql) {
  const [u1, u2, s1, s2, d1] = [id(901), id(902), id(911), id(912), id(921)];
  const items = { reported: id(931), sameSpace: id(932), otherSpace: id(933) };
  await sql(`insert into public.users (id) values ('${u1}'), ('${u2}')`);
  await sql(`insert into public.spaces (id) values ('${s1}'), ('${s2}')`);
  await sql(
    `insert into public.sealed_items (space_id, id, version, author_user_id, author_device_id) values ` +
      `('${s1}', '${items.reported}', 1, '${u1}', '${d1}'), ('${s1}', '${items.sameSpace}', 1, '${u1}', '${d1}'), ('${s2}', '${items.otherSpace}', 1, '${u2}', '${d1}')`,
  );
  await sql(`insert into public.reports (reporter_id, reported_id, space_id, reason, item_ids, sealed) values ('${u2}', '${u1}', '${s1}', 'spam', '["${items.reported}"]', 'sealed')`);
  // A report naming an item id in another space doesn't open that space's item.
  await sql(`insert into public.reports (reporter_id, reported_id, space_id, reason, item_ids, sealed) values ('${u2}', '${u1}', '${s1}', 'other', '["${items.otherSpace}"]', 'sealed')`);
  const owner = (await sql("select id from public.sealed_items order by id")).map((r) => r.id);
  assert.deepEqual(owner, [items.reported, items.sameSpace, items.otherSpace], "the owner (the server) reads every row");
  await sql("set role ilov3u_moderator");
  try {
    const seen = (await sql("select id, space_id from public.sealed_items order by id")).map((r) => r.id);
    assert.deepEqual(seen, [items.reported], "the moderator reads only the reported item");
    assert.equal((await sql("select count(*)::int as n from public.reports"))[0].n, 2, "and every report");
  } finally {
    await sql("reset role");
  }
}
