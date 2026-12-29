// The room for photos and films: 1 GB for the two of them, 20 with plus. Once it's full, a new photo or film waits, and
// nothing else does: words, voice notes, stickers, drawings and the shrine go on as always, and nothing already there
// ever goes. So whoever sends photos asks first, before one is picked and again as it's sent:
//
//   const room = useRoom();
//   if (!room.may({ kept: go, say: setHint })) return;
//
// `kept` runs by itself once plus is on. Somebody with plus who filled all 20 GB hears it in a line (`say`). Off
// (LIMITS_ON, PLUS_ON): it's always true and nothing is fetched.
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { LIMITS_ON, NEARLY_FULL, PLUS_ON, STORAGE_LIMITS, countStorage, sizeWords } from "../../../shared/limits.js";
import { roomQuery } from "../../lib/room.js";
import { Row } from "../me/parts.jsx";
import { openPaywall } from "./open.js";
import RoomArt from "./RoomArt.jsx";
import { usePaid } from "./usePlus.js";

export const ROOM_PAGE = "/world/me/room";
const ROOMY = Object.freeze({ use: null, paid: true, may: () => true });

/** The paywall's words when it's full. */
export const fullWords = () => ({ head: `your ${sizeWords(STORAGE_LIMITS.free)} is full`, line: "everything stays. one of you pays for both." });

export function useRoom() {
  if (!LIMITS_ON || !PLUS_ON) return ROOMY; // a constant per build
  /* eslint-disable react-hooks/rules-of-hooks */
  const paid = usePaid();
  const navigate = useNavigate();
  const { data } = useQuery(roomQuery);
  /* eslint-enable react-hooks/rules-of-hooks */
  // (Counted here with what this phone knows of plus: bought a second ago, it's 20 GB at once.)
  const use = data ? countStorage(data.bytes, { paid }) : null;
  return {
    use,
    paid,
    may({ kept, say } = {}) {
      if (!use?.blocked) return true;
      if (paid) say?.(`your ${sizeWords(use.limit)} are full. make some room in settings, under photos & videos ♡`);
      else openPaywall("room", { ...fullWords(), art: <RoomArt size={84} />, free: { words: "make some room", act: () => navigate(ROOM_PAGE) }, kept });
      return false;
    },
  };
}

/** Settings' quiet line, from 80 %: how much of it is used, and the way to make some room. */
export function RoomRow() {
  const { use } = useRoom();
  if (!use || use.bytes < use.limit * NEARLY_FULL) return null;
  return <Row to={ROOM_PAGE} icon="photo" tone="peach" label="photos & videos" detail={use.over ? "full" : `${sizeWords(use.bytes)} of ${sizeWords(use.limit)}`} />;
}
