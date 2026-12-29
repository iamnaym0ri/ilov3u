import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { failureText } from "../../useDuo.js";
import { alreadyWaiting, sealMade, startMade } from "./send.js";

/**
 * "Give it to them ♡" from a solo game (phase 7b): seals what was made as the made game's part,
 * starts the match and opens it. `give(body, options)`: `state` is "idle", "giving", "given" or
 * "waiting" (one is already waiting to be opened); `error` says why it didn't go. `duo`: the made
 * game itself is open around the maker, so it starts there and nothing has to be opened.
 */
export function useGive(game, part, { partner, duo = null } = {}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [state, setState] = useState("idle");
  const [error, setError] = useState(null);
  async function give(body, options = {}) {
    if (state === "giving") return;
    setState("giving");
    setError(null);
    try {
      const item = await sealMade(game, part, body);
      if (duo) {
        const match = await duo.start({ ...options, item });
        if (!match) throw new Error();
        setState("given");
        return;
      }
      const answer = await startMade(game, { ...options, item }, { queryClient });
      // One live match per game: an unopened one (theirs or ours) is still waiting.
      if (answer?.existing) {
        setState("waiting");
        setError(alreadyWaiting(partner));
        return;
      }
      setState("given");
      navigate(`/world/play?duo=${game}`);
    } catch (failure) {
      setState("idle");
      setError(failure?.message ? failureText(failure, "that didn’t send, try again? ♡") : "that didn’t send, try again? ♡");
    }
  }
  return { give, state, error };
}
