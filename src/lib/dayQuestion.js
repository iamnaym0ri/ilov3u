// The daily question on this phone: read from its own store and answered into it (what any of it means: question.js).
import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { phoneDay } from "./days.js";
import { localStore } from "./deviceUser.js";
import { fromStore } from "./fromStore.js";
import { tellTrouble } from "./optimistic.js";
import { DAY_ANSWER, PROFILE, QUESTION_KINDS, REACTION, answerBody, bookOf } from "./question.js";

export * from "./question.js";

/**
 * The one place that says whether this app has the daily question: its core must know the kind `day_answer` (build 29; an
 * older one would send it as something unknown). Off, nothing of it shows anywhere.
 */
export async function questionReady() {
  if (!coreAvailable()) return false;
  return (await defaultCore().knows?.("day-answer")) === true;
}
export const useQuestionReady = () => useQuery({ queryKey: ["core", "question-ready"], enabled: coreAvailable(), staleTime: Infinity, meta: { persist: false, kinds: [] }, queryFn: questionReady }).data === true;

const key = ["core", "day-answers"];
/** What `bookOf` is made from. The hearts lie among the chat's, so they're only fetched once there's an answer to wear one. */
async function read() {
  const core = defaultCore();
  const items = await core.items({ kinds: [DAY_ANSWER, PROFILE] });
  return bookOf(items.some((item) => item.kind === DAY_ANSWER) ? [...items, ...(await core.items({ kinds: [REACTION] }))] : items);
}
/** `bookOf` of what this phone holds. (The items themselves never get here: a covered answer stays behind.) */
export function useAnswers({ enabled = true } = {}) {
  const ready = useQuestionReady();
  return useQuery({ queryKey: key, enabled: enabled && ready, ...fromStore(QUESTION_KINDS), queryFn: read });
}

/** Today, by this phone's own clock: a new day shows within the minute, and at once as the app comes back. */
export function useToday() {
  const [day, setDay] = useState(phoneDay);
  useEffect(() => {
    const look = () => !document.hidden && setDay(phoneDay());
    look();
    const timer = setInterval(look, 30_000);
    document.addEventListener("visibilitychange", look);
    return () => (clearInterval(timer), document.removeEventListener("visibilitychange", look));
  }, []);
  return day;
}

/** Writes or changes this person's answer to a day (`{ day, question, text }`): here at once, and back as it was if it couldn't be. */
export function useSaveAnswer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft) => {
      const body = answerBody(draft);
      if (!body) throw new Error("a word or two, please.");
      const items = await defaultCore().items({ kinds: [DAY_ANSWER] });
      const day = bookOf(items).days[body.day];
      // (Theirs came while this one was being changed: both are open now, and stay as they were read.)
      if (day?.open) return null;
      return day?.mine ? defaultCore().edit(day.mine.id, body) : defaultCore().send(DAY_ANSWER, body);
    },
    onMutate: async (draft) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData(key);
      const body = answerBody(draft);
      const had = before?.days[draft.day];
      if (before && body && !had?.open) {
        const mine = { id: null, text: body.text, at: body.setAt, hearted: false };
        queryClient.setQueryData(key, { ...before, days: { ...before.days, [body.day]: { day: body.day, question: body.question, open: false, theirs: null, ...had, mine: { ...had?.mine, ...mine } } } });
      }
      return { before };
    },
    onError: (_error, _draft, context) => {
      queryClient.setQueryData(key, context?.before);
      tellTrouble({ words: "that didn’t save" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** A heart on their answer, or not any more. */
export function useHeartAnswer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }) => defaultCore().react(id, on ? "heart" : null),
    onMutate: async ({ day, on }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData(key);
      const had = before?.days[day];
      if (had?.open) queryClient.setQueryData(key, { ...before, days: { ...before.days, [day]: { ...had, theirs: { ...had.theirs, hearted: on } } } });
      return { before };
    },
    onError: (_error, _heart, context) => {
      queryClient.setQueryData(key, context?.before);
      tellTrouble({ words: "that didn’t save" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

// ---------- the day's other question ----------
const OTHER = "question-other";
/** The day whose other question this phone shows, or null. */
export const otherDay = () => localStore.getItem(OTHER) || null;
/** `[on, turn]`: whether `day` shows its other question here, and the way to change that. */
export function useOther(day) {
  const [shown, setShown] = useState(otherDay);
  const turn = useCallback(() => {
    const next = otherDay() === day ? null : day;
    try {
      if (next) localStore.setItem(OTHER, next);
      else localStore.removeItem(OTHER);
    } catch {
      // Storage refused: for as long as the page is open.
    }
    setShown(next);
  }, [day]);
  return [shown === day, turn];
}

// ---------- which open days were looked at on this phone ----------
const SEEN = "question-seen";
const KEEP = 200;
/** The days, or null when this phone never kept any (a new phone: nothing of the past is news then). */
export function seenDays() {
  try {
    const kept = JSON.parse(localStore.getItem(SEEN) ?? "null");
    return Array.isArray(kept) ? kept : null;
  } catch {
    return null;
  }
}
export function seeDays(days) {
  try {
    localStore.setItem(SEEN, JSON.stringify([...new Set([...(seenDays() ?? []), ...days])].slice(-KEEP)));
  } catch {
    // Storage refused: it opens once more next time.
  }
}
