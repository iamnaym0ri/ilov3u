// What the two of them have done so far, read from this phone's own store: nothing is asked of a server, and nobody is told. It's
// read only while there's a list to show (useFirsts.js), and again when something it counts has changed.
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { useStats } from "../../lib/days.js";
import { fromStore } from "../../lib/fromStore.js";
import { TOGETHER } from "../me/widgetValues.js";
import { readDrawn } from "../sketchbook/pieces.js";
import { factsFrom } from "./found.js";

const SMALL = ["profile", "mood", TOGETHER, "pet", "pet_care", "shrine_hero", "song", "pin", "day_answer", "ask"];
/** The newer things a phone's app may have or not (core.knows). */
const NEWER = ["pet", "day-answer", "ask"];

async function readSmall() {
  const core = defaultCore();
  const [items, ...known] = await Promise.all([core.items({ kinds: SMALL }), ...NEWER.map((name) => Promise.resolve(core.knows?.(name)).catch(() => false))]);
  return { items, knows: NEWER.filter((_, i) => known[i] === true) };
}

/**
 * `{ facts, knows }`, or null until it's been read. What they made is there at once; what has to be counted (messages, kisses, notes: the
 * app's own stats) and looked for in the chat (a drawing sent there) waits for a quiet moment, so it never holds up a message.
 */
export function useFacts(enabled) {
  const on = enabled && coreAvailable();
  const small = useQuery({ queryKey: ["core", "firsts"], enabled: on, ...fromStore(SMALL), queryFn: readSmall }).data ?? null;
  const stats = useStats({ enabled: on }).data ?? null;
  const drawn = useQuery({ queryKey: ["core", "firsts", "drawn"], enabled: on, ...fromStore(["chat"], { calm: true }), queryFn: async () => (await readDrawn(1).catch(() => ({ found: [] }))).found.map(({ mine }) => ({ mine })) }).data ?? null;
  return useMemo(() => (small && stats && drawn ? { facts: factsFrom(small.items, { stats, drawn }), knows: small.knows } : null), [small, stats, drawn]);
}
