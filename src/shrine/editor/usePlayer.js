// What the editor's one player is doing now (songs.js), for anything that shows it.
import { useSyncExternalStore } from "react";
import { onPlayer, playerState } from "./songs.js";

export const PART = "part"; // the player's key for the song's chosen part
export const usePlayer = () => useSyncExternalStore(onPlayer, playerState, playerState);
