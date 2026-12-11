// Light-hearted ribbon copy, in the app's own zone (UTC for now).
import { ribbonMessages } from "./ribbonMessages.js";
// Placeholder ribbon lines until the copy pass.
const funny = [
  "currently buffering… cutely",
  "running on snacks and good vibes",
  "today's plan: one small nice thing",
  "a little silly, a little sleepy",
  "loading the good part of the day",
  "brb, admiring the sky",
];

const sweet = [
  "little things, ridiculously loved",
  "a flower, a song, a small happy thought",
  "glad you're here",
  "a soft day is still a good day",
  "thinking of you",
  "one small kindness at a time",
];

const faces = ["(ﾉ´ヮ`)ﾉ*:･ﾟ✧", "♪ ヽ(･ˇ∀ˇ･ゞ)", "(づ｡◕‿‿◕｡)づ", "٩(ˊᗜˋ*)و", "(ง •̀ᴗ•́)ง", "(˘ ³˘)♡", "ヾ(⌐■_■)ノ♪", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", "(๑˃ᴗ˂)ﻭ", "(つ≧▽≦)つ", "♪ (ᵔ◡ᵔ) ♪", "(¬_¬)", "(¬‿¬)", "(눈_눈)", "(－_－) zZ", "(>_>)", "(•_•) ..."];
const dancers = [
  { left: "╰", face: "(˶ᵔ ᵕ ᵔ˶)", right: "╯" },
  { left: "ヽ", face: "(≧◡≦)", right: "ﾉ" },
  { left: "٩", face: "(ˊᗜˋ*)", right: "و" },
  { left: "づ", face: "(˘ ³˘)", right: "づ" },
  { left: "♪", face: "(ᵔ◡ᵔ)", right: "ノ" },
  { left: "ง", face: "(•̀ᴗ•́)", right: "ง" },
  { left: "╰", face: "(⌒▽⌒)", right: "╯" },
  { left: "ヽ", face: "(｡◕‿◕｡)", right: "ﾉ" },
  { left: "っ", face: "(˶>ᴗ<˶)", right: "っ" },
  { left: "٩", face: "(๑˃ᴗ˂๑)", right: "و" },
  { left: "ノ", face: "(=^･ω･^=)", right: "ノ" },
  { left: "╰", face: "(˘ᵕ˘)", right: "╯" },
];
const sideFaces = [
  { face: "(¬_¬)", reaction: "side-eye", charm: "..." },
  { face: "(¬‿¬)", reaction: "smug", charm: "✧" },
  { left: "¯\\_", face: "(ツ)", right: "_/¯", reaction: "shrug", charm: "?" },
  { face: "(눈_눈)", reaction: "side-eye", charm: "..." },
  { face: "(－_－)", reaction: "sleepy", charm: "zZ" },
  { face: "(>_>)", reaction: "side-eye", charm: "?" },
  { face: "(￣▽￣)", reaction: "smug", charm: "✧" },
  { left: "┐", face: "(•_•)", right: "┌", reaction: "shrug", charm: "..." },
  { face: "(ಠ_ಠ)", reaction: "side-eye", charm: "!" },
  { face: "(˘-˘)", reaction: "sleepy", charm: "zZ" },
  { face: "(<_<)", reaction: "side-eye", charm: "..." },
  { face: "(¬ᴗ¬)", reaction: "smug", charm: "♡" },
  { left: "╮", face: "(￣へ￣)", right: "╭", reaction: "shrug", charm: "?" },
  { face: "(≖_≖)", reaction: "side-eye", charm: "..." },
  { face: "(－ω－)", reaction: "sleepy", charm: "zZ" },
  { face: "(ಠ‿ಠ)", reaction: "smug", charm: "✧" },
  { left: "┐", face: "(°-°)", right: "┌", reaction: "shrug", charm: "?" },
  { face: "(¬､¬)", reaction: "side-eye", charm: "..." },
];
const steps = ["sway", "hop", "wiggle", "two-step"];
const mod = (n, size) => ((n % size) + size) % size;

export function localDay(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function ribbonMoment(now = Date.now()) {
  const sixHours = 6 * 60 * 60 * 1000, offset = 0;
  const window = Math.floor((now + offset) / sixHours);
  return { day: localDay(now), slot: mod(window, 4), nextAt: (window + 1) * sixHours - offset };
}

export function dailyRibbon(day = localDay(), { slot = 0, feeling = null } = {}) {
  const index = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const birthday = false; // no birthday is configured until phase 2
  const period = Math.max(0, Math.min(3, Math.trunc(slot) || 0));
  const mood = Object.hasOwn(ribbonMessages, feeling) ? feeling : null;
  const sequence = index * 5 + period * 3;
  const messages = mood
    ? [0, 1, 2].map(offset => ribbonMessages[mood][mod(sequence + offset, ribbonMessages[mood].length)])
    : [funny[mod(sequence, funny.length)], sweet[mod(sequence, sweet.length)], funny[mod(sequence + 15, funny.length)]];
  return {
    day, birthday, slot: period, feeling: mood, messages,
    face: faces[mod(index, faces.length)],
    dancers: [0, 4, 8].map(offset => dancers[mod(index + offset, dancers.length)]),
    sides: [0, 5, 10].map(offset => sideFaces[mod(index + offset, sideFaces.length)]),
    dance: steps[mod(index, steps.length)],
  };
}
