import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { oklch, wcagContrast } from "culori";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FEELINGS } from "../shared/moods.js";

// The shrine (src/shrine/): the app's home page since phase 5b (ProfilePage, decorated by the two of
// them on sealed items), and the source app's public-page parts it was built from. This bundles the
// folder on its own and renders its parts with sample data.
// A build sets NODE_ENV to production when it isn't set; then the libraries loaded after it (motion's
// JSX) would make production elements for the development renderer imported above, which reads
// their children as lists without keys (the warning 5b fixed). Development, before anything builds.
process.env.NODE_ENV = "development";
const root = new URL("..", import.meta.url).pathname;
const shrineDir = new URL("../src/shrine/", import.meta.url);
// Inside node_modules, so the bundle finds React and the rest the way the app does.
mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-shrine-"));
after(() => rmSync(out, { recursive: true, force: true }));

await build({
  root,
  configFile: false,
  logLevel: "silent",
  // Development JSX, to match the development React that node loads (and keep its warnings real).
  mode: "development",
  plugins: [react()],
  // motion stays outside the bundle, loaded by node as the app's own copy: bundled, its components
  // logged React's list-key warning for children they were handed (phase 5b's fix).
  build: { ssr: "src/shrine/index.js", outDir: out, emptyOutDir: true, write: true, minify: false },
});
const shrine = await import(pathToFileURL(join(out, readdirSync(out).find((file) => /^index\.m?js$/.test(file)))).href);
// React's list-key warnings are collected: the last test wants none.
const warnings = [];
const html = (component, props) => {
  const log = console.error;
  console.error = (...args) => {
    if (String(args[0]).includes('unique "key" prop')) {
      warnings.push(args.map(String).join(" "));
      return;
    }
    log(...args);
  };
  try {
    return renderToStaticMarkup(createElement(component, props));
  } finally {
    console.error = log;
  }
};
const source = (file) => readFileSync(new URL(file, shrineDir), "utf8");

test("The shrine bundles on its own and exports every part phase 5 mounts", () => {
  for (const name of ["ProfilePage", "ProfileCard", "InterestTiles", "EnterSplash", "Door", "SongCard", "WorldWelcome", "TodayCard", "ProfileLinks", "PinBoard", "IntroSplash", "Decorate"]) {
    assert.equal(typeof shrine[name], "function", `${name} is exported`);
  }
  assert.deepEqual(Object.keys(shrine.INTEREST_LABELS).sort(), ["art", "artist", "ballet", "fashion"]);
  const files = readdirSync(shrineDir, { recursive: true }).filter((file) => statSync(new URL(file, shrineDir)).isFile());
  for (const left of ["CosplayShelf", "CosplayPortrait", "BirthdayBanner", "BirthdayName"]) {
    assert.ok(!files.some((file) => file.startsWith(left)), `${left} stays out`);
    for (const file of files) assert.ok(!source(file).includes(left), `${file} doesn't use ${left}`);
  }
});

test("The profile card shows the name, badges, bio and the user's own profile links", () => {
  const profile = {
    name: "sample",
    avatarUrl: null,
    badges: ["artist", "ballet"],
    bioLines: ["first line", "second line"],
    socials: { tiktok: { handle: "@sample.name" }, discord: { username: "sample_name" } },
    views: 1234,
  };
  const card = html(shrine.ProfileCard, { profile, entered: false, gyroscope: false });
  assert.match(card, /aria-label="sample&#x27;s profile"/);
  assert.match(card, /<span class="pcard__initial" aria-hidden="true">s<\/span>/, "No photo: the name's first letter");
  assert.match(card, /data-badge="artist"/);
  assert.match(card, /aria-label="Ballet dancer"/);
  assert.match(card, /<span class="pcard__bio-text">first line<\/span>/, "Before entering, the first bio line sits still");
  assert.match(card, /first line\. second line/, "Screen readers get every line");
  assert.match(card, /href="https:\/\/www\.tiktok\.com\/@sample\.name"/, "TikTok opens the user's own profile");
  assert.match(card, /@sample\.name/);
  assert.match(card, /sample_name/, "Discord shows the user's own username to copy");
  assert.match(card, /1,234 views/);
  const quiet = html(shrine.ProfileCard, { profile: { ...profile, badges: undefined, socials: null, views: null }, entered: false });
  assert.doesNotMatch(quiet, /pcard__social|pcard__views|data-badge=/);
});

test("Interest tiles, the door, the splash and the song card render their copy", () => {
  const tiles = html(shrine.InterestTiles, { interests: [{ key: "art", title: "Drawing", line: "mostly cats", fact: "a fact", source: "https://example.com/fact" }] });
  assert.match(tiles, /Things I&#x27;m into/);
  assert.match(tiles, /data-interest="art"/);
  assert.match(tiles, /tap for a fact/);
  assert.match(tiles, /href="https:\/\/example\.com\/fact"/);
  assert.match(html(shrine.Door, { unlocked: false }), /One drawer is locked[\s\S]*Open the drawer/);
  assert.match(html(shrine.Door, { unlocked: true }), /Welcome back[\s\S]*Enter your world/);
  assert.match(html(shrine.EnterSplash, {}), /tap to enter/);
  assert.equal(html(shrine.SongCard, { song: null }), "");
  const song = html(shrine.SongCard, { song: { provider: "youtube", url: "https://www.youtube.com/watch?v=sample", embedId: "sample", title: "A sample song", artist: "Sample Artist" } });
  assert.match(song, /A sample song/);
  assert.match(song, /Sample Artist/);
  assert.match(song, /aria-label="Open on YouTube"/);
  assert.match(song, /<a class="songcard__source"[^>]*><span aria-hidden="true">YouTube ↗<\/span><\/a>/, "No brand logo on a link to a song: the service's name instead");
});

test("Today, the bio, the links and the loves show only what partner A shared", () => {
  const today = html(shrine.TodayCard, {
    name: "sample",
    today: { updatedAt: null, items: [
      { key: "feeling", label: "Feeling", value: "Happy", emoji: "😊", tone: "happy", note: "good day" },
      { key: "energy", label: "Social battery", value: "Low battery", face: "(-_-)", level: 1 },
    ] },
  });
  assert.match(today, /sample right now/);
  assert.match(today, /data-tone="happy"/);
  assert.match(today, /“good day”/);
  assert.match(today, /aria-valuenow="40"/, "Battery level 1 of 0-4 is 40%");
  assert.equal(html(shrine.TodayCard, { today: { items: [] } }), "");
  const links = html(shrine.ProfileLinks, { socials: { tiktok: { handle: "a", url: "https://www.tiktok.com/@a" }, instagram: { handle: "b", url: "https://www.instagram.com/b" } } });
  assert.match(links, /data-count="2"/);
  assert.match(links, /href="https:\/\/www\.tiktok\.com\/@a"[\s\S]*href="https:\/\/www\.instagram\.com\/b"/, "TikTok first, Instagram second");
  assert.equal(html(shrine.ProfileLinks, { socials: {} }), "");
  assert.match(html(shrine.ProfileBio, { lines: ["one", "two"] }), /<p>one<\/p><p>two<\/p>/);
  // Inside the shrine's bio button: spans (a button holds no paragraphs), so its words are its name.
  assert.match(html(shrine.ProfileBio, { lines: ["one", "two"], inline: true }), /^<span class="profile-bio"><span class="profile-bio__line">one<\/span><span class="profile-bio__line">two<\/span><\/span>$/);
  assert.match(html(shrine.ProfileLoves, { loves: ["tea"], name: "sample" }), /THINGS SAMPLE LOVES/);
  assert.match(html(shrine.ViewCount, { count: 1200 }), /1,200/);
  assert.match(html(shrine.WorldWelcome, { name: "sample", intro: false }), /there you are, lovely\.[\s\S]*sample/);
});

test("simple-icons: a brand logo only ever links to the user's own profile", () => {
  const uses = {};
  for (const file of readdirSync(shrineDir).filter((name) => name.endsWith(".jsx"))) {
    const found = source(file).match(/import \{([^}]+)\} from "simple-icons"/);
    if (found) uses[file] = found[1].split(",").map((name) => name.trim()).sort();
  }
  // TikTok and Instagram open the profile; Discord copies the username. Nothing else.
  assert.deepEqual(uses, { "ProfileCard.jsx": ["siDiscord", "siTiktok"], "PublicStatus.jsx": ["siInstagram", "siTiktok"] });
  const elsewhere = readdirSync(new URL("../src/", import.meta.url), { recursive: true })
    .filter((file) => /\.(jsx?|mjs)$/.test(file) && !file.startsWith("shrine/"))
    .filter((file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8").includes("simple-icons"));
  assert.deepEqual(elsewhere, [], "No other part of the app uses simple-icons");
});

test("Partner A's public mood and presentation cards are readable tints of the love palette", () => {
  const status = source("PublicStatus.css");
  const tones = Object.fromEntries(
    [...status.matchAll(/data-tone="(\w+)"\]\s*\{\s*--tone:\s*(#\w+);\s*--tone-soft:\s*(#\w+);\s*--tone-line:\s*(#\w+);/g)].map(([, key, tone, soft, line]) => [key, { tone, soft, line }]),
  );
  for (const key of [...FEELINGS.map((feeling) => feeling.key), "rose", "iris", "night", "cloud"]) {
    const card = tones[key];
    assert.ok(card, `the ${key} card has a tint`);
    assert.ok(oklch(card.tone).c >= 0.03, `${key} card still reads as a colour, not grey`);
    assert.ok(wcagContrast(card.tone, card.soft) >= 4.5, `${key} card: label text`);
    assert.ok(wcagContrast("#fffaff", card.tone) >= 4.5, `${key} card: pill text`);
  }
});

test("Every frame, background, font and colour the shrine offers is drawn in its CSS, from tokens (lists/71, 72)", async () => {
  const { FRAMES, BACKGROUNDS, FONTS, COLOURS } = await import("../shared/shrine.js");
  // request 445 B2: the frames' jewellery, the palette and the new backdrops live in frames.css.
  const stage = source("stage/stage.css") + source("stage/portrait.css") + source("stage/frames.css");
  const names = source("stage/nameArt.css");
  // lists/152: each frame is drawn in pictures of our own (stage/frameArt.js, public/frames), each backdrop
  // in stage/backdrops.css over public/backdrops; both are drawings, so their colours are their own.
  const art = source("stage/frameArt.js");
  const backdrops = source("stage/backdrops.css");
  // "plain" and "lilac" and "plum" are the stage's own defaults (no attribute rule of their own).
  for (const { key } of FRAMES) assert.match(art, new RegExp(`^  "?${key}"?: \\{`, "m"), `frame ${key}`);
  for (const { key } of BACKGROUNDS.filter((b) => b.key !== "lilac")) assert.match(backdrops, new RegExp(`data-bg="${key}"`), `background ${key}`);
  for (const [, file] of (art + stage + backdrops).matchAll(/["(](\/(?:frames|backdrops)\/[\w-]+\.(?:webp|svg))/g)) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  for (const { key } of FONTS) assert.match(names, new RegExp(`data-font="${key}"`), `font ${key}`);
  for (const { key } of COLOURS.filter((c) => c.key !== "plum")) assert.match(stage, new RegExp(`data-colour="${key}"`), `colour ${key}`);
  // CUTE AND CLEAN: theme and material tokens only, no colour of its own; no outside art (a font file isn't art).
  const rules = stage.replace(/\/\*[\s\S]*?\*\//g, "");
  // (The frames are drawings since lists/152: their light and their dyes are their own.)
  assert.doesNotMatch(source("stage/stage.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/--thread: #f0667c;|color: #46152a;|rgb\((?:255 255 255|255 249 243|30 10 16) \/ [.\d]+\)/g, ""), /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, "colours come from tokens");
  assert.doesNotMatch(rules.replace(/url\("\/fonts\/[a-z0-9-]+\.woff2"\)/g, ""), /url\((?!"data:)/, "every frame and background is drawn here");
  // The frames move with transform and opacity only (lists/71): no animated layout or paint.
  for (const [, name, body] of rules.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
    const props = [...body.matchAll(/([a-z-]+):/g)].map(([, prop]) => prop);
    const allowed = name === "stage-write" ? ["clip-path"] : name === "stage-draw" ? ["stroke-dashoffset"] : ["opacity", "translate", "rotate", "scale", "transform"];
    for (const prop of props) assert.ok(allowed.includes(prop), `${name} animates ${prop}`);
  }
  // Reduce Motion: everything rests.
  assert.match(stage, /prefers-reduced-motion: reduce\) \{\s*\.shrine--stage \*,[\s\S]*animation: none !important[\s\S]*\.shrine-portrait \*::after \{ animation: none !important; transition: none !important; \}/);
});

test("The centre stage (lists/69, 71, 72, 74, 75): whose, the name, the portrait, the caption, the ledge, the board, the song", async () => {
  const { foldShrine } = await import("../shared/shrine.js");
  const actions = new Proxy({}, { get: () => async () => {} });
  // Whose: the partner's first; "you" is one's own.
  const tabs = html(shrine.WhoseSwitch, { whose: "theirs", partner: "mochi", onChange: () => {} });
  assert.match(tabs, /aria-selected="true"[^>]*><span class="shrine-switch__name">mochi<[\s\S]*aria-selected="false"[^>]*><span class="shrine-switch__name">you</);
  assert.match(html(shrine.EditButton, { name: "mochi", onClick: () => {} }), /aria-label="Decorate mochi’s shrine"/);
  // The name: big, one line, shrinking for a long one; another script's letters run wider.
  const name = html(shrine.ShrineName, { name: "mochi", by: "bun" });
  assert.match(name, /data-font="flourish"[^>]*style="--size:52px"/);
  assert.match(name, /class="art art-swash shrine-name__swash"[\s\S]*class="art-ruby"/, "the swash ends in a ruby heart");
  assert.match(name, /by bun/);
  assert.equal(shrine.nameSize("mochi"), 52);
  assert.ok(shrine.nameSize("Bartholomew-Christabel") < 32 && shrine.nameSize("Bartholomew-Christabel") >= 26);
  assert.ok(shrine.nameSize("小林さくらちゃん") < shrine.nameSize("sakurachan"), "wider letters, a smaller size");
  // The portrait: its frame, the shimmer while the sealed photo opens, never the photo's reference.
  const photo = html(shrine.Portrait, { hero: { photo: "media:0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70", frame: "fairy-lights", focus: "top" }, name: "mochi" });
  assert.match(photo, /data-frame="fairy-lights"/);
  assert.match(photo, /data-loading="true"/);
  // lists/152: the frame is its own drawing, behind and over the photo's edge, and says nothing to VoiceOver.
  assert.match(photo, /class="fr" data-fr="fairy-lights" data-side="back"[^>]*aria-hidden="true"[\s\S]*class="shrine-portrait__window"[\s\S]*class="fr" data-fr="fairy-lights" data-side="front"[^>]*aria-hidden="true"/);
  assert.doesNotMatch(photo, /media:/);
  // request 445 B1: the editor opens only from the pencil; an empty portrait says where it is.
  assert.match(html(shrine.Portrait, { hero: null, name: "mochi", canEdit: true }), /<button[^>]*aria-label="mochi’s photo goes here\. The pencil, top left, puts it there"/);
  assert.doesNotMatch(html(shrine.Portrait, { hero: null, name: "you" }), /<button/, "nothing to tap on one's own");
  assert.match(html(shrine.Portrait, { hero: null, name: "you" }), /your portrait goes here/);
  // The caption, its place and date; lines take turns.
  assert.equal(shrine.placeLine({ place: "The Little Bakery", date: "2025-06-14" }), "the little bakery · 14 june 2025");
  const caption = html(shrine.Caption, { bio: { lines: ["my favourite person"], place: "since the day by the lake", date: "2025-06-14" }, name: "mochi" });
  assert.match(caption, /<p class="shrine-caption">[\s\S]*my favourite person[\s\S]*since the day by the lake · 14 june 2025/);
  assert.match(html(shrine.Caption, { bio: { lines: ["one", "two"] }, name: "mochi" }), /<button[^>]*aria-label="(one|two)\. Show the next line"/);
  assert.match(html(shrine.Caption, { bio: null, name: "mochi", canEdit: true }), /<button type="button" class="shrine-caption shrine-caption--empty">a line about mochi goes here/);
  assert.equal(html(shrine.Caption, { bio: null, name: "you" }), "");
  // The ledge: lighting and leaving in theirs; a heart back and "light one back" in one's own.
  const now = Date.now();
  const lit = [{ id: "c1", kind: "pin", mine: true, state: "open", createdAt: 1, place: 1, body: { type: "note", ledge: "candle", candle: "cream", board: false, setAt: now - 60_000 } }];
  const theirs = foldShrine(lit, { whose: "theirs" });
  const ledge = html(shrine.Ledge, { ledge: theirs.ledge, own: false, name: "mochi", partner: "mochi", actions });
  assert.match(ledge, /aria-label="a cream candle, burns until [^"]+"/);
  assert.match(ledge, /light a candle/);
  assert.match(ledge, /leave something/);
  assert.match(ledge, /1 lit today/);
  const received = foldShrine(lit.map((i) => ({ ...i, mine: false })), { whose: "mine" });
  const own = html(shrine.Ledge, { ledge: received.ledge, own: true, name: "you", partner: "bun", actions });
  assert.match(own, /aria-label="a cream candle, burns until [^"]+\. send a heart back"/);
  assert.match(own, /light one back/);
  assert.doesNotMatch(own, /leave something/);
  const bare = shrine.ledgeRow({ candles: [], offerings: [] });
  assert.deepEqual(bare, [], "a bare shelf is bare");
  // The board about the person.
  const pins = foldShrine(
    [
      { id: "p1", kind: "pin", mine: true, state: "open", createdAt: 1, place: 1, body: { type: "note", about: "reasons", items: ["your laugh", "your hands"] } },
      { id: "p2", kind: "pin", mine: true, state: "open", createdAt: 2, place: 2, body: { type: "note", about: "amazing", items: ["drawing", "naps"] } },
      { id: "p3", kind: "pin", mine: true, state: "open", createdAt: 3, place: 3, body: { type: "note", about: "cheer", items: ["tea", "a walk"], done: [1] } },
    ],
    { whose: "theirs" },
  );
  const board = html(shrine.AboutBoard, { pins: pins.pins, wishes: [], name: "mochi", designer: true, own: false, actions, onAdd: () => {} });
  assert.match(board, /about mochi/);
  assert.doesNotMatch(board, /3 pins/, "no count");
  assert.match(board, /aria-label="Pin something about mochi"/);
  assert.match(board, /reasons i love you, 1 of 2: your laugh/);
  assert.match(board, /class="shrine-sticker" data-shape="round"[\s\S]*?<span class="shrine-sticker__text">naps<\/span>/);
  assert.match(board, /how to cheer mochi up[\s\S]*data-done="true"[\s\S]*a walk/);
  const visit = html(shrine.AboutBoard, { pins: [], wishes: [], name: "you", designer: false, own: true, actions, onAdd: () => {} });
  assert.doesNotMatch(visit, /Pin something/, "only the designer pins");
  assert.match(visit, /my little wishlist[\s\S]*add a wish/, "one's own wishes need a list");
  // A wish reads as its own words on the person's own shrine (step 43 looks for them), and as
  // "mochi's wish: …" with the tick on the designer's.
  const wish = [{ id: "w1", text: "a picnic", mine: true, ticked: false }];
  const ownWish = html(shrine.AboutBoard, { pins: [], wishes: wish, name: "you", designer: false, own: true, actions, onAdd: () => {} });
  // seq 327, point 4: one line for VoiceOver, the wish and its state, and no control to change it.
  assert.match(ownWish, /role="text" aria-label="a picnic, not ticked yet"/);
  assert.doesNotMatch(ownWish, /role="checkbox"|aria-pressed|<button[^>]*>\s*<span class="shrine-pin__box"/);
  const tickedWish = html(shrine.AboutBoard, { pins: [], wishes: [{ ...wish[0], ticked: true }], name: "you", designer: false, own: true, actions, onAdd: () => {} });
  assert.match(tickedWish, /role="text" aria-label="a picnic, ticked"/);
  assert.doesNotMatch(ownWish, /Tick it off/, "nothing to tick on one's own shrine");
  const theirWish = html(shrine.AboutBoard, { pins: [], wishes: [{ ...wish[0], mine: false }], name: "mochi", designer: true, own: false, actions, onAdd: () => {} });
  assert.match(theirWish, /aria-label="mochi’s wish: a picnic. Tick it off"/);
  assert.match(html(shrine.AboutBoard, { pins: [], wishes: [], name: "mochi", designer: true, own: false, actions }), /reasons you love mochi, what they’re amazing at, their little wishes<\/strong><small>the pencil, top left, pins them here/);
  // request 445 B1: the eighth pin, our firsts, as ticket stubs that answer a tap.
  const firsts = foldShrine([{ id: "f1", kind: "pin", mine: true, state: "open", createdAt: 1, place: 1, body: { type: "note", about: "firsts", items: ["the bakery queue"] } }], { whose: "theirs" });
  assert.match(html(shrine.AboutBoard, { pins: firsts.pins, wishes: [], name: "mochi", designer: true, own: false, actions }), /our firsts[\s\S]*<button type="button" class="shrine-ticket"[\s\S]*no\. 1[\s\S]*the bakery queue/);
  // The song card and its equaliser.
  const tune = { id: "s1", url: "https://music.apple.com/us/album/x/1?i=2", title: "a sample song", artist: "someone", preview: "https://a/p.m4a", clip: { start: 12, length: 15 } };
  const song = html(shrine.StageSong, { songs: [tune], name: "mochi", player: { kind: "loop", playing: false, muted: false } });
  assert.match(song, /a song for mochi/);
  assert.match(song, /Apple Music/);
  assert.match(song, /class="art-eq "[^>]*aria-hidden="true"/);
  assert.doesNotMatch(song, /data-playing/, "resting while paused");
  // request 445 B2: the record, and the chosen part said and drawn as a thin line while it plays.
  assert.match(song, /class="shrine-song__record"[\s\S]*class="shrine-song__disc"/);
  assert.match(song, /aria-label="plays 0:12–0:27 on a loop"/);
  const playing = html(shrine.StageSong, { songs: [tune], name: "mochi", player: { kind: "loop", playing: true, muted: false, round: { start: 12, length: 15, at: 1 } } });
  assert.match(playing, /data-playing="true"[\s\S]*class="shrine-song__progress" style="--length:15s"/);
  assert.match(html(shrine.StageSong, { songs: [{ ...tune, url: "https://open.spotify.com/track/x", preview: null }], name: "mochi", player: { kind: "link" } }), /<a class="shrine-song__play[^>]*aria-label="Open [^"]* in Spotify"/, "a song only Spotify has opens there");
  assert.match(html(shrine.EqBars, { playing: true }), /data-playing="true"/);
  assert.match(html(shrine.StageSong, { songs: [], name: "mochi", designer: true }), /<button type="button" class="shrine-song shrine-song--empty">/);
  assert.equal(html(shrine.StageSong, { songs: [], name: "you", designer: false }), "");
});

test("The editor: six tabs in the stage's order; the frames are the real frames; plus choices say nothing while plus is off (#381)", async () => {
  const { FRAMES, FONTS, foldShrine } = await import("../shared/shrine.js");
  const { countShrine, PLUS_ON } = await import("../shared/limits.js");
  assert.equal(PLUS_ON, false, "scripts/test-no-plus.mjs renders them with it on too");
  const theirs = foldShrine([], { whose: "theirs" });
  const props = { setTab: () => {}, shrine: theirs, name: "mochi", counts: countShrine(theirs), actions: {}, onClose: () => {} };
  assert.deepEqual(shrine.EDITOR_TABS.map(([key]) => key), ["photo", "name", "caption", "pins", "song", "backdrop"]);
  // Its keyboard and its scheme read the page; its names are the session's.
  const html = (component, more) => {
    const had = globalThis.document;
    globalThis.getComputedStyle = () => ({ getPropertyValue: () => "" });
    globalThis.window = { innerWidth: 414, innerHeight: 896 };
    globalThis.document = { body: { classList: { contains: () => false } }, documentElement: { dataset: {}, classList: { contains: () => false } }, getElementById: () => ({}) };
    try {
      return renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(component, more)));
    } finally {
      globalThis.document = had;
      delete globalThis.getComputedStyle;
      delete globalThis.window;
    }
  };
  const photo = html(shrine.DecoratePanel, { ...props, tab: "photo" });
  assert.equal((photo.match(/, with plus"|shrine-plus/g) ?? []).length, 0, "the animated frames carry no plus mark");
  for (const { label } of FRAMES) assert.match(photo, new RegExp(`aria-label="${label}"`), label);
  assert.match(photo, /aria-label="Choose a photo of mochi"/);
  // lists/152: the shrine itself, live, above the tools; it's only a picture (no taps, nothing for VoiceOver).
  assert.match(photo, /class="live" data-part="photo" aria-hidden="true"[\s\S]*live-shrine"[^>]*inert=""/);
  const name = html(shrine.DecoratePanel, { ...props, tab: "name" });
  for (const { label } of FONTS) assert.match(name, new RegExp(`aria-label="${label}"`), label);
  for (const side of ["font", "effect", "colour", "line", "words"]) assert.match(name, new RegExp(`role="tab"[^>]*>${side}<`), side);
  const pins = html(shrine.DecoratePanel, { ...props, tab: "pins" });
  assert.equal((pins.match(/aria-label="Pin: /g) ?? []).length, 15, "fifteen kinds of pin");
  assert.match(pins, /aria-label="Pin: amazing at"/);
  // request 445 B1: no "when" or "where" any more (folded into the caption).
  const caption = html(shrine.DecoratePanel, { ...props, tab: "caption" });
  assert.match(caption, /<textarea/);
  assert.doesNotMatch(caption, /type="date"/);
  assert.match(html(shrine.DecoratePanel, { ...props, tab: "song" }), /it plays softly whenever mochi opens the shrine/);
  assert.match(html(shrine.DecoratePanel, { ...props, tab: "backdrop" }), /aria-label="writing desk"/);
});

test("29 frames with their own art; gifts by the frame; the story line's days; the drag's lean", async () => {
  const { FRAMES, FRAME_SPOTS, OFFERINGS, foldShrine } = await import("../shared/shrine.js");
  assert.equal(FRAMES.length, 29);
  assert.ok(["crochet", "candle-lace", "gold-foil", "vine", "starry", "hearts", "pearls", "ribbon"].every((key) => FRAMES.some((f) => f.key === key)));
  for (const key of ["rose", "tulips", "heart", "cherry", "moon", "shell", "key", "bow"]) assert.ok(OFFERINGS.some((o) => o.key === key), key);
  const gift = (id, at, spot) => ({ id, kind: "pin", mine: true, state: "open", createdAt: at, place: at, body: { type: "note", ledge: "offering", offering: "moon", board: false, ...(spot ? { spot } : {}), setAt: at } });
  const folded = foldShrine([gift("a", 1), ...Array.from({ length: FRAME_SPOTS + 1 }, (_, i) => gift(`f${i}`, 10 + i, "frame"))], { whose: "theirs" });
  const { frameGifts, ledgeRow, storyDays, leanOf } = shrine;
  const hung = frameGifts(folded.ledge);
  assert.equal(hung.length, FRAME_SPOTS, "the newest few hang by the frame");
  assert.ok(!hung.some((g) => g.id === "f0"));
  const shelf = ledgeRow(folded.ledge).map((t) => t.id);
  assert.ok(shelf.includes("a") && shelf.includes("f0"), "the rest stay on the ledge, nothing hidden");
  assert.ok(!shelf.some((id) => hung.some((g) => g.id === id)));
  assert.equal(storyDays("2025-10-29", "2026-12-15"), 413);
  assert.equal(storyDays("2026-12-15", "2026-12-15"), 1);
  assert.equal(storyDays(null, "2026-12-15"), null);
  assert.equal(storyDays("2027-01-01", "2026-12-15"), null);
  assert.deepEqual(leanOf(0, 0, 300, 375), { x: 0, y: 0 });
  assert.deepEqual(leanOf(1000, -1000, 300, 375), { x: 7, y: 7 }, "gentle: never past 7 degrees");
  // The story line, its number a sticker; the picker: candles first, then where a gift goes.
  assert.match(html(shrine.ShrineName, { name: "mochi", by: "bun", days: 412 }), /my favourite person<\/span> for <button type="button" class="shrine-story__days"[^>]*>412<\/button> days/);
  assert.doesNotMatch(html(shrine.ShrineName, { name: "mochi", by: "bun" }), /shrine-story__days/);
  // Round 6: another line and other words under the name; the thread that joins two names is only the thread's.
  const { NAME_LINES } = await import("../shared/shrine.js");
  assert.deepEqual([...shrine.DRAWN].sort(), NAME_LINES.map((l) => l.key).filter((key) => key !== "thread" && key !== "none").sort(), "every line in the list is drawn");
  for (const { key } of NAME_LINES) {
    const page = html(shrine.ShrineName, { name: "mochi", by: "bun", days: 412, look: { nameLine: key } });
    assert.equal(page.includes("shrine-name__swash"), key === "thread", key);
    assert.equal(page.includes(`data-line="${key}"`), key !== "thread" && key !== "none", key);
    assert.doesNotMatch(page, /NaN|undefined/, key);
  }
  const told = (look, days = 412) => html(shrine.ShrineName, { name: "mochi", by: "bun", days, look }).replace(/<svg[\s\S]*?<\/svg>/g, "");
  assert.match(told({ story: "best" }), /<span>the best part of my day, <\/span><button type="button" class="shrine-story__days"[^>]*>412<\/button> days in a row/);
  assert.match(told({ story: "own", storyText: "mine for {n}" }, 1), /<span>mine for <\/span><button[^>]*aria-label="1 day"[^>]*>1<\/button> day</);
  assert.doesNotMatch(told({ story: "none" }), /shrine-story/);
  assert.match(told({ story: "none" }), /by bun/);
  assert.doesNotMatch(html(shrine.ShrineName, { name: "mochi", by: null, days: 412 }), /shrine-story/, "a bare shrine says nothing yet");
  const lines = source("stage/nameLine.css");
  for (const [, name, frames] of lines.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) for (const [, prop] of frames.matchAll(/([a-z-]+):/g)) assert.ok(["transform", "opacity", "stroke-dashoffset"].includes(prop), `${name} moves ${prop}`);
  assert.match(lines, /prefers-reduced-motion: reduce/);
  const charms = html(shrine.FrameGifts, { gifts: hung, own: true });
  assert.equal((charms.match(/class="frame-gift"/g) ?? []).length, FRAME_SPOTS);
  assert.match(charms, /aria-label="a moon charm[^"]*send a heart back"/);
});

test("No part logs React's list-key warning (phase 5b)", () => {
  assert.deepEqual(warnings, []);
});
