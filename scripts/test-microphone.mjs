// The microphone after the shrine has sounded (1.0 (28): no voice note could be recorded once a song had played). WebKit
// refuses it while navigator.audioSession.type is one that only plays; this stands in for that rule.
import assert from "node:assert/strict";
import { test } from "node:test";

const session = { type: "auto" };
let tracks = [];
let trouble = [];
const stream = () => ({ getTracks: () => (tracks = [{ stopped: false, stop() { this.stopped = true; } }]) && tracks });
const getUserMedia = async () => {
  if (!["auto", "play-and-record"].includes(session.type)) throw Object.assign(new Error("AudioSession category is not compatible with audio capture."), { name: "InvalidStateError" });
  const next = trouble.shift();
  if (next) throw Object.assign(new Error(next), { name: next });
  return stream();
};
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { audioSession: session, mediaDevices: { getUserMedia } } });
const { openMicrophone, playAloud } = await import("../src/lib/shrineAudio.js");

test("the stand-in refuses as WebKit does", async () => {
  session.type = "ambient";
  await assert.rejects(getUserMedia(), { name: "InvalidStateError" });
  session.type = "auto";
});
test("before anything has sounded", async () => {
  const mic = await openMicrophone();
  assert.equal(session.type, "play-and-record");
  mic.release();
  assert.equal(session.type, "auto");
});
test("after the shrine's song, and while a song plays aloud", async () => {
  playAloud("song", false);
  assert.equal(session.type, "ambient");
  let mic = await openMicrophone();
  assert.equal(session.type, "play-and-record");
  // A song that starts or stops meanwhile doesn't take the microphone away.
  playAloud("song", true);
  assert.equal(session.type, "play-and-record");
  mic.release();
  mic.release();
  assert.equal(session.type, "playback");
  assert.ok(tracks.every((track) => track.stopped));
  mic = await openMicrophone();
  playAloud("song", false);
  mic.release();
  assert.equal(session.type, "ambient");
});
test("a phone still busy with the sound: once more; a no stays a no", async () => {
  trouble = ["AbortError"];
  (await openMicrophone()).release();
  trouble = ["NotAllowedError"];
  await assert.rejects(openMicrophone(), { name: "NotAllowedError" });
  trouble = ["AbortError", "AbortError"];
  await assert.rejects(openMicrophone(), { name: "AbortError" });
  assert.equal(session.type, "ambient", "and the session is as it was");
});
