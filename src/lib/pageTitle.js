// The name of the page the two of them share (round 3; "us" until they call it something else): one small sealed
// item, `us_title` { text, font, colour, effect, setAt }, kept like "together since" (days.js): either of them sets it,
// each edits their own item, the newest `setAt` shows on both phones. A phone that doesn't know the kind never asks
// for it and goes on saying "us"; the server learns nothing of it.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { plainLetters } from "../../shared/plainLetters.js";
import { COLOURS, EFFECTS, FONTS, isHexColour } from "../../shared/shrine.js";
import { clearedBody, ownItem, spaceValue } from "../world/me/widgetValues.js";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";
import { tellTrouble } from "./optimistic.js";

export const PAGE_TITLE = "us_title";
export const TITLE_MOST = 24;
export const PLAIN_TITLE = Object.freeze({ text: "", font: "handwritten", colour: "plum", effect: "plain" });
/** What it says when they haven't called it anything. */
export const titleWords = (title) => title.text || "us";

const key = ["core", "us-title"];
const known = (list, value, plain) => (list.some((one) => one.key === value) ? value : plain);
const words = (text) => [...plainLetters(text).replace(/\s+/g, " ").trimStart()].slice(0, TITLE_MOST).join("");

/** What a kept title says and wears; anything this phone doesn't know falls back to the plain one. */
export function titleOf(body) {
  if (!body || typeof body !== "object") return PLAIN_TITLE;
  return {
    text: words(body.text).trim(),
    font: known(FONTS, body.font, PLAIN_TITLE.font),
    colour: isHexColour(body.colour) ? body.colour.toLowerCase() : known(COLOURS, body.colour, PLAIN_TITLE.colour),
    effect: known(EFFECTS, body.effect, PLAIN_TITLE.effect),
  };
}
export const sameTitle = (a, b) => ["text", "font", "colour", "effect"].every((field) => a[field] === b[field]);

/** What is kept: the title, or (all of it plain again) that it was taken away. */
export function titleBody(title, now = Date.now()) {
  const next = titleOf(title);
  return sameTitle(next, PLAIN_TITLE) ? clearedBody({ now }) : { ...next, setAt: Math.floor(now / 1000) };
}

export const usePageTitle = () =>
  useQuery({
    queryKey: key,
    enabled: coreAvailable(),
    ...fromStore([PAGE_TITLE]),
    queryFn: async () => titleOf(spaceValue(await defaultCore().items({ kinds: [PAGE_TITLE] }), PAGE_TITLE)),
  });

/** Kept for both; on this phone at once, and back as it was if it couldn't be. */
export function useSavePageTitle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (title) => {
      const mine = ownItem(await defaultCore().items({ kinds: [PAGE_TITLE] }), PAGE_TITLE);
      const body = titleBody(title);
      return mine ? defaultCore().edit(mine.id, body) : defaultCore().send(PAGE_TITLE, body);
    },
    onMutate: async (title) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData(key);
      queryClient.setQueryData(key, titleOf(title));
      return { before };
    },
    onError: (_error, _title, context) => {
      queryClient.setQueryData(key, context?.before);
      tellTrouble({ words: "that didn’t save" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
