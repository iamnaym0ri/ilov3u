import { useSaveMemory, useSavedMessages } from "../../lib/chat.js";
import { isKept } from "../../lib/kept.js";
import { haptic } from "../../lib/native.js";
import { SHELF, keptWords, said } from "../../lib/said.js";
import { RedHeart } from "./signals.jsx";

/** "keep in our memories" for a letter, a little note or a jar note (the chat has its own, on the held message and in the viewer). */
export default function SaveMemory({ sourceId, what = "letter", className = "mail-reveal__pill" }) {
  const save = useSaveMemory();
  const kept = useSavedMessages().data?.get(sourceId);
  if (!sourceId) return null;
  const on = isKept(kept);
  const press = () => {
    haptic("light");
    save.mutate(
      { sourceId, keep: !on },
      {
        onSuccess: () => {
          haptic("success");
          said(on ? { ...keptWords({ keep: false }), text: `the ${what} stays where it is` } : { ...keptWords({ keep: true }), to: SHELF.replace("photo", "words") });
        },
        onError: () => said({ title: on ? "that one stayed" : "that didn’t save", text: "try it again in a moment", mark: "out" }),
      },
    );
  };
  return (
    <button type="button" className={className} aria-pressed={on} disabled={save.isPending} onClick={press}>
      <RedHeart size={16} /> {on ? "in our memories" : "keep in our memories"}
    </button>
  );
}
