// The client lays out by person (me / partner), never by seat or role (phase 2e, ACCOUNTS.md section 4).
//
// - No role anywhere in src/ or shared/: no admin, no owner, no "partner A / partner B" identifiers,
//   no seat-keyed layout. Whatever was one person's is now both people's (or development only).
// - Seats (`a` / `b`) only where a stable order matters, through shared/people.js: who moves first
//   in a game and the colours of their pieces. Everything else that touches a seat is on the short
//   allowlist below, each with its reason.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCANNED = ["src", "shared"];
const CODE = /\.(js|jsx|mjs)$/;
const STYLE = /\.css$/;

/** Role words: none of these belong in the client, in code, copy, class names or comments. */
export const ROLE = [
  [/\badmin/i, "admin"],
  [/\b(useIsOwner|isOwner|useIsAdmin|isAdmin|confirmOwner)\b/, "an owner or admin check"],
  [/\b[Pp]artner[AB]\b/, "a partnerA / partnerB identifier"],
  [/\bLAYOUT\b/, "the seat-keyed LAYOUT"],
  [/\b(HersOnly|HisSettings|HerSettings|oneSided)\b/, "a one-sided screen"],
];

/** In code (not comments): the old placeholder names, as copy someone would see. */
export const ROLE_COPY = [[/[Pp]artner [AB]\b/, "\"partner A / B\" as copy"]];

/** Seat checks: allowed only in shared/people.js and on the allowlist. */
export const SEAT = [
  [/\.seat\b/, "reads a seat"],
  [/\bseat\s*[!=]==|[!=]==\s*seat\b/, "compares a seat"],
  [/\b(seatOf|otherSeat|idOfSeat|isSeat|useSeat|seatOfUser|mySeat)\b/, "a seat helper"],
  [/\bSEATS\b/, "the seat list"],
  [/[!=]==\s*["'`][ab]["'`]|["'`][ab]["'`]\s*[!=]==/, "compares with \"a\" / \"b\""],
  [/\bseat:\s*["'`][ab]["'`]/, "names a seat"],
  [/data-seat\b/, "a seat as a data attribute"],
];

/**
 * Where a seat may appear. `only` narrows an entry to the lines that match it. Kept short: turn
 * order, colour, and two things on their way out.
 */
export const ALLOW = [
  { path: "shared/people.js", why: "the one place seats are defined" },
  { path: "shared/duo/", why: "turn order: the duo games' rules key their two players by seat (who moves first, whose turn)" },
  { path: "src/world/play/together/", why: "turn order and colour: the duo screens show whose turn it is and colour each player's pieces by seat (data-owner)" },
  { path: "src/shared/opening/AppSignIn.jsx", only: /devSignIn|devSeat/, why: "development only: the development sign-in opens seat a or b of the development space" },
  { path: "src/lib/session.js", only: /devSignIn/, why: "development only: the same development sign-in" },
  { path: "src/world/play/games/dexterity/rhythm-tap/songs.js", only: /match\[2\] === "b"/, why: "not a seat: \"b\" is a flat in a note name" },
  { path: "src/world/pet/body/", why: "not a seat: the pet's bones, where a pose's `seat` is how it sits and legs are named by a letter (f, b)" },
];

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? (name === "node_modules" ? [] : walk(path)) : [path];
  });

const isComment = (line) => /^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line);
const allowed = (file, line) => ALLOW.some((entry) => (entry.path.endsWith("/") ? file.startsWith(entry.path) : file === entry.path) && (!entry.only || entry.only.test(line)));

/** Every role word and every seat check outside the allowlist, in one file's text. */
export function findIssues(file, text) {
  const issues = [];
  const code = CODE.test(file);
  text.split("\n").forEach((line, i) => {
    const at = `${file}:${i + 1}`;
    for (const [pattern, what] of ROLE) if (pattern.test(line)) issues.push(`${at} ${what}: ${line.trim().slice(0, 120)}`);
    if (!code || isComment(line)) return;
    const bare = line.replace(/\/\/.*$/, "");
    for (const [pattern, what] of ROLE_COPY) if (pattern.test(bare)) issues.push(`${at} ${what}: ${line.trim().slice(0, 120)}`);
    if (allowed(file, line)) return;
    for (const [pattern, what] of SEAT) if (pattern.test(bare)) issues.push(`${at} ${what}: ${line.trim().slice(0, 120)}`);
  });
  return issues;
}

const files = SCANNED.flatMap((dir) => walk(join(ROOT, dir)))
  .map((path) => relative(ROOT, path).split("\\").join("/"))
  .filter((file) => CODE.test(file) || STYLE.test(file));

test("the detector catches role and seat checks, and lets the allowlist through", () => {
  const caught = (file, line) => findIssues(file, line).length > 0;
  assert(caught("src/x.jsx", "const admin = useIsAdmin();"));
  assert(caught("src/x.jsx", "if (isOwner) return null;"));
  assert(caught("src/x.css", ".partnerB-card { color: red; }"));
  assert(caught("src/x.js", "// partnerA's phone"), "role words count in comments too");
  assert(caught("src/x.jsx", "const name = data?.name ?? \"Partner A\";"));
  assert(!caught("src/x.jsx", "// the names as written (partner A, partner B)"), "prose in a comment isn't copy");
  assert(caught("src/x.jsx", "const mine = me.seat === \"a\";"));
  assert(caught("src/x.jsx", "if (seat === them) flip();"));
  assert(caught("src/x.js", "const theirs = people.seatOf(id);"));
  assert(caught("src/x.jsx", "<div data-seat={seat} />"));
  assert(caught("src/x.js", "const { LAYOUT } = session;"));
  assert(!caught("src/x.js", "const layout = mosaic(items.length);"), "a layout isn't LAYOUT");
  assert(!caught("src/x.js", "\"🏸 badminton\""), "a word that only contains the letters");
  assert(!caught("shared/duo/hush.js", "if (state.turn === \"a\") return otherSeat(seat);"), "turn order");
  assert(!caught("src/world/play/together/DuoStage.jsx", "<div data-owner={role} data-side={role === me ? \"me\" : \"them\"} />"), "colour");
  assert(!caught("src/lib/session.js", "mutationFn: (seat) => devSignIn(seat === \"new\" ? { adult: false } : { seat }),"), "development sign-in");
  assert(caught("src/lib/session.js", "const mine = me.seat === \"a\";"), "an `only` entry covers its lines, not the whole file");
});

test("the allowlist is short, and every entry says why", () => {
  assert(ALLOW.length <= 8, `the allowlist has ${ALLOW.length} entries`);
  for (const entry of ALLOW) assert(entry.why && entry.why.length > 10, `${entry.path} says why`);
  for (const entry of ALLOW) {
    const exists = files.some((file) => (entry.path.endsWith("/") ? file.startsWith(entry.path) : file === entry.path));
    assert(exists, `${entry.path} still exists (or drop it from the allowlist)`);
  }
});

test("src/ and shared/ have no role checks, and touch seats only through people.js and the allowlist", () => {
  assert(files.length > 300, `scanned ${files.length} files`);
  const issues = files.flatMap((file) => findIssues(file, readFileSync(join(ROOT, file), "utf8")));
  assert.deepEqual(issues, [], `\n${issues.join("\n")}`);
});

test("the session hands screens people, not seats or roles", () => {
  const session = readFileSync(join(ROOT, "src/lib/session.js"), "utf8");
  assert.match(session, /export function usePeople\(\)/);
  for (const gone of ["useIsAdmin", "useIsOwner", "useSeat", "seatOfUser", "LAYOUT"]) assert(!session.includes(gone), `${gone} is gone`);
  const people = readFileSync(join(ROOT, "shared/people.js"), "utf8");
  for (const name of ["makePeople", "seatOf", "otherSeat", "whose", "NOBODY"]) assert(people.includes(name), `people.js has ${name}`);
});
