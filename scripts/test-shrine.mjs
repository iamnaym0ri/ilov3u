import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { oklch, parse, wcagContrast } from "culori";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";
import react from "@vitejs/plugin-react";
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
  for (const name of ["ProfilePage", "ProfileCard", "InterestTiles", "EnterSplash", "Door", "SongCard", "WorldWelcome", "TodayCard", "ProfileLinks", "PinBoard", "IntroSplash", "Decorate", "HeroFrame", "Notices", "Reactions", "ShrineBoard", "ShrineMusic", "ShrineAnimation"]) {
    assert.equal(typeof shrine[name], "function", `${name} is exported`);
  }
  assert.deepEqual(Object.keys(shrine.INTEREST_LABELS).sort(), ["art", "artist", "ballet", "fashion"]);
  const files = readdirSync(shrineDir);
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

// The lilac band from the source app's palette test: violet to pink, or close to grey.
const inLilacBand = (colour) => { const { c, h } = oklch(colour); return c < 0.015 || (h >= 290 && h <= 355); };

test("Partner A's public mood and presentation cards use the same lilac tints", () => {
  const status = source("PublicStatus.css");
  const tones = Object.fromEntries(
    [...status.matchAll(/data-tone="(\w+)"\]\s*\{\s*--tone:\s*(#\w+);\s*--tone-soft:\s*(#\w+);\s*--tone-line:\s*(#\w+);/g)].map(([, key, tone, soft, line]) => [key, { tone, soft, line }]),
  );
  for (const key of [...FEELINGS.map((feeling) => feeling.key), "rose", "iris", "night", "cloud"]) {
    const card = tones[key];
    assert.ok(card, `the ${key} card has a tint`);
    for (const [name, colour] of Object.entries(card)) assert.ok(inLilacBand(parse(colour)), `${key} card --tone${name === "tone" ? "" : `-${name}`} leaves the lilac band (hue ${oklch(colour).h?.toFixed(0)})`);
    assert.ok(oklch(card.tone).c >= 0.03, `${key} card still reads as a colour, not grey`);
    assert.ok(wcagContrast(card.tone, card.soft) >= 4.5, `${key} card: label text`);
    assert.ok(wcagContrast("#fffaff", card.tone) >= 4.5, `${key} card: pill text`);
  }
});

test("The shrine's parts: the hero in its frame, notices with reactions, the pinboard, animations (phase 5b)", () => {
  const theirs = html(shrine.HeroFrame, { hero: { id: "h", photo: "media:0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70", frame: "heart", focus: "top", mine: false }, names: "you & sample", onSwap: () => {} });
  assert.match(theirs, /data-frame="heart"/);
  assert.match(theirs, /data-focus="top"/);
  assert.match(theirs, /alt="you &amp; sample together"/);
  assert.match(theirs, /aria-label="Swap the hero photo"[^>]*>swap it back ♡/, "The partner's photo: swapping it is putting up one's own");
  assert.doesNotMatch(theirs, /media:/, "A photo is read through the core, never by its reference");
  assert.match(html(shrine.HeroFrame, { hero: null, names: "a & b", onSwap: () => {} }), /aria-label="Add a hero photo"[\s\S]*data-frame="paper"|data-frame="paper"[\s\S]*aria-label="Add a hero photo"/);

  const notices = html(shrine.Notices, {
    partnerName: "sample",
    onReact: () => {},
    notices: [
      { id: "n1", part: "hero", action: "swapped", mine: false, at: Date.now() - 60_000, reactions: [{ id: "r1", reaction: "🥹", mine: true }] },
      { id: "n2", part: "pin", action: "added", mine: true, at: Date.now() - 120_000, reactions: [{ id: "r2", reaction: "♥", mine: false }] },
    ],
  });
  assert.match(notices, /sample swapped the hero photo/);
  assert.match(notices, /You pinned something new/);
  assert.match(notices, /aria-label="React 🥹 to sample swapped the hero photo"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*aria-label="React 🥹 to sample swapped the hero photo"/, "Their own reaction shows as set");
  assert.doesNotMatch(notices, /React [^"]* to You pinned/, "Nobody reacts to their own notice");
  assert.equal(html(shrine.Notices, { notices: [], partnerName: "x", onReact: () => {} }), "");

  const pins = [
    { id: "p1", type: "note", text: "a sample note", colour: "pink", style: "tape", mine: true, reactions: [], comments: [{ id: "c1", text: "aw", mine: false }] },
    { id: "p2", type: "memory", text: "a kept message", colour: "cream", style: "pin", mine: false, reactions: [{ id: "r3", reaction: "♥", mine: false }], comments: [] },
    { id: "p3", type: "song", url: "https://music.apple.com/us/album/x/1?i=2", text: "a sample song", colour: "sky", style: "pin", mine: false, reactions: [], comments: [] },
  ];
  const board = html(shrine.ShrineBoard, { pins, partnerName: "sample", onReact: () => {}, onComment: async () => {}, onUncomment: () => {}, onRemove: async () => {}, onAdd: () => {} });
  assert.match(board, /data-colour="pink"[^>]*>|data-colour="pink"/);
  assert.match(board, /home-pin__tape/);
  assert.match(board, /from you ♡[\s\S]*a sample note/);
  assert.match(board, /from sample ♡[\s\S]*“a kept message”/);
  assert.match(board, /♫ a sample song/);
  assert.match(board, /aria-label="Notes on a sample note"[^>]*>💬 <!-- -->1|aria-label="Notes on a sample note"[^>]*>💬 1/);
  assert.match(board, /aria-label="Pin something"/);
  assert.match(html(shrine.ShrineBoard, { pins: [], partnerName: "x", onAdd: () => {} }), /Either of you can add to the board/);

  assert.equal((html(shrine.ShrineAnimation, { animation: "hearts" }).match(/<span/g) ?? []).length, 14);
  assert.equal(html(shrine.ShrineAnimation, { animation: "none" }), "");
  assert.match(html(shrine.ShrineMusic, { songs: [], onAdd: () => {} }), /add a song for the two of you/);
});

test("Every frame, background, font, colour and animation the shrine offers is drawn in its CSS", async () => {
  const { FRAMES, BACKGROUNDS, FONTS, COLOURS, ANIMATIONS } = await import("../shared/shrine.js");
  const css = source("shrine.css");
  for (const { key } of FRAMES.filter((f) => f.key !== "paper")) assert.match(css, new RegExp(`data-frame="${key}"`), `frame ${key}`);
  for (const { key } of BACKGROUNDS.filter((b) => b.key !== "lilac")) assert.match(css, new RegExp(`data-bg="${key}"`), `background ${key}`);
  for (const { key } of FONTS.filter((f) => f.key !== "default")) assert.match(css, new RegExp(`data-font="${key}"`), `font ${key}`);
  for (const { key } of COLOURS.filter((c) => c.key !== "plum")) assert.match(css, new RegExp(`data-colour="${key}"`), `colour ${key}`);
  for (const { key } of ANIMATIONS.filter((a) => a.key !== "none" && a.key !== "hearts")) assert.match(css, new RegExp(`data-animation="${key}"`), `animation ${key}`);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*\.shrine-anim \{ display: none; \}/, "Animations stay still for reduced motion");
  assert.doesNotMatch(css, /url\((?!"data:)/, "No outside art: every frame and background is drawn here");
});

test("No part logs React's list-key warning (phase 5b)", () => {
  assert.deepEqual(warnings, []);
});
