// Putting a drawing on its way (requests 491 and 503; one place for it since round 3): sealed with a picture of it, it
// goes as a chat message, on the partner's lock or home screen (`on`, `h`) or as a love note (`paper`, `under`). What
// is sent has the form it always had: ink.js drawingBody. And the wish for their wallpaper (round 4), as words in the chat.
import { useCallback } from "react";
import { MutationObserver, useQueryClient } from "@tanstack/react-query";
import { coreAvailable } from "../../lib/core.js";
import { useSession } from "../../lib/session.js";
import { drawingBody, pictureFile } from "./ink.js";

/** `ready()`: the core's state, for a page that can be drawn on before it's there. Answers `{ id, sent }`, `sent` a promise of whether it's in the store, or `{ error }`. */
export function useSendDrawing(ready = null) {
  const queryClient = useQueryClient();
  const me = useSession().data?.me?.id;
  return useCallback(
    async (strokes, { on = null, h = null, paper = "cream", under = null, back = null } = {}) => {
      if (!coreAvailable()) return { error: "drawings go from the ilov3u app ♡" };
      const state = ready ? await ready() : "ready";
      if (state !== "ready") return { error: state === "alone" ? "pair up first, then draw them one ♡" : "open ilov3u once, then send it ♡" };
      const drawing = drawingBody({ strokes, paper, on, h, under, back });
      if (!drawing) return { error: "this one is very full. try a simpler one ♡" };
      const file = await pictureFile(drawing);
      // The chat's code loads now, not before: the canvas opens with as little as possible.
      const { newClientId, sendMessageOptions } = await import("../../lib/chat.js");
      const clientId = newClientId();
      const sent = new MutationObserver(queryClient, sendMessageOptions(queryClient, me))
        .mutate({ clientId, kind: "image", body: "", drawing, attachments: [{ id: `note-${Date.now()}`, file, type: "image", mime: "image/png", width: drawing.w, height: drawing.h, previewUrl: URL.createObjectURL(file) }] })
        .then(() => true, () => false);
      return { id: clientId, sent };
    },
    [queryClient, me, ready],
  );
}

/** What the wish says, in their chat, from the one who asks. It names the way there. */
export const WISH = "can i have your wallpaper? then i can draw right on your real screen ♡ (play, our sketchbook, your phone)";

/** `ask()`: one tap sends the wish. A promise of whether it's on its way. */
export function useAskWallpaper(ready = null) {
  const queryClient = useQueryClient();
  const me = useSession().data?.me?.id;
  return useCallback(async () => {
    if (!coreAvailable() || (ready && (await ready()) !== "ready")) return false;
    const { newClientId, sendMessageOptions } = await import("../../lib/chat.js");
    return new MutationObserver(queryClient, sendMessageOptions(queryClient, me)).mutate({ clientId: newClientId(), kind: "text", body: WISH, replyTo: null }).then(
      () => true,
      () => false,
    );
  }, [queryClient, me, ready]);
}
