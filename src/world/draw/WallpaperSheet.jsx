// "that's my wallpaper" (request 568): one sheet. This person's phone, the photo that is their wallpaper on it, and one
// button. It comes up from their settings, or from the partner's wish. What's given is sealed on this phone first
// (lib/drawnScreens.js useGiveWallpaper).
import { useState } from "react";
import { haptic } from "../../lib/native.js";
import { useGiveWallpaper } from "../../lib/drawnScreens.js";
import Phone from "../sketchbook/Phone.jsx";
import { myTall, PLACE_IT, usePlacing, WallShell } from "./WallShell.jsx";

/** `which`: "lock" (it stands for both screens until there's a second) or "home". `screen`: the one given now, or null. `onClose(given)`. */
export default function WallpaperSheet({ which = "lock", screen = null, name, onClose }) {
  const give = useGiveWallpaper();
  const [trouble, setTrouble] = useState("");
  const { photo, spot, hold, style, choose, input } = usePlacing({ onTrouble: setTrouble });
  const tall = myTall();
  const giveIt = async (close) => {
    haptic("light");
    setTrouble("");
    try {
      await give.mutateAsync({ which, file: photo.file, spot });
      haptic("success");
      close(true);
    } catch (error) {
      setTrouble(error?.message || "that didn’t work. try again?");
    }
  };
  return (
    <WallShell
      label={`your wallpaper, for ${name} to draw on`}
      tall={tall}
      onClose={onClose}
      phone={<><Phone which={which} screen={photo?.screen ?? screen} tall={tall} style={style} className={photo ? "phone--placing" : ""} />{hold}</>}
      foot={(close) => (
        <>
          <h1>{photo ? "is that it?" : `show ${name} your ${which === "home" ? "home screen" : "wallpaper"}`}</h1>
          <p>{photo ? PLACE_IT : `then ${name} draws right on it. it’s sealed before it leaves your phone.`}</p>
          <p className="wallsheet__trouble" role="alert">{trouble}</p>
          <button type="button" className="wallsheet__go" disabled={give.isPending} onClick={photo ? () => giveIt(close) : choose}>
            {give.isPending ? "sealing it…" : photo ? "that’s my wallpaper" : "pick the photo"}
          </button>
          <button type="button" className="wallsheet__other" data-hidden={photo ? undefined : ""} inert={!photo} disabled={give.isPending} onClick={choose}>another photo</button>
        </>
      )}
    >
      {input}
    </WallShell>
  );
}
