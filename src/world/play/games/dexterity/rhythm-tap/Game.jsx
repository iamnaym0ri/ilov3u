import { useEffect, useMemo, useState } from "react";
import { Card, Choice, Go, Quiet } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import GameShell from "../_kit/GameShell.jsx";
import { audioSessionSupported, setAudioSession } from "../_kit/sound.js";
import { bestScore, readText, writeText } from "../_kit/storage.js";
import { Cover } from "./covers.jsx";
import { createEngine } from "./engine.js";
import Scene from "./Scene.jsx";
import { SONGS, songById } from "./songs.js";
import { renderSong } from "./synth.js";
import Tuner from "./Tuner.jsx";
import "./rhythm.css";

const HUD = [
  { name: "score", initial: "0", label: "points" },
  { name: "combo", className: "dex-combo" },
];
const LEVELS = [
  ["gentle", "gentle", "on the beat"],
  ["lively", "lively", "every note"],
];

// The run's report for the server: it counts the songs cleared at 70% or better itself (the
// all-three sticker), and gives the stickers a run earns (phase 7a).
const report = (result) => ({ score: Math.round(result.score), accuracy: Math.round(result.accuracy), fullCombo: Boolean(result.fullCombo), ...(result.song ? { song: result.song } : {}) });
const over = (result) => ({
  count: result.score,
  unit: "points",
  line: result.fullCombo ? "every single note" : `${result.accuracy}% in time, ${result.maxCombo} in a row`,
});
const songBest = (id) => Math.max(bestScore("rhythm-tap", `${id}:gentle`), bestScore("rhythm-tap", `${id}:lively`));

export default function Game({ onFinish }) {
  const [songId, setSongId] = useState(() => songById(readText("rhythm-tap:song", SONGS[0].id)).id);
  const [difficulty, setDifficulty] = useState(() => (readText("rhythm-tap:difficulty", "gentle") === "lively" ? "lively" : "gentle"));
  const [buffer, setBuffer] = useState(null);
  const [broken, setBroken] = useState(false);
  const [tuning, setTuning] = useState(false);
  const song = songById(songId);

  useEffect(() => {
    let alive = true;
    setBuffer(null);
    setBroken(false);
    renderSong(song)
      .then((rendered) => alive && setBuffer(rendered))
      .catch(() => alive && setBroken(true));
    return () => {
      alive = false;
    };
  }, [song]);

  // the music may ignore the silent switch only while this game is open
  useEffect(() => () => setAudioSession("auto"), []);

  const settings = useMemo(() => ({ song, difficulty, buffer }), [song, difficulty, buffer]);

  function chooseSong(id) {
    if (id !== songId) feel("lift");
    setSongId(id);
    writeText("rhythm-tap:song", id);
  }
  function chooseDifficulty(value) {
    setDifficulty(value);
    writeText("rhythm-tap:difficulty", value);
  }

  const menu = (play) => (
    <div className="rhythm-menu">
      <div className="rhythm-songs" role="group" aria-label="songs">
        {SONGS.map((each) => {
          const best = songBest(each.id);
          return (
            <button key={each.id} type="button" className="rhythm-song" aria-pressed={each.id === songId} onClick={() => chooseSong(each.id)}>
              <i className="rhythm-sleeve" aria-hidden="true">
                <i className="rhythm-disc" />
                <Cover id={each.id} />
              </i>
              <span>
                <b>{each.title}</b>
                <small>{each.mood}</small>
              </span>
              {best > 0 && <em aria-label={`your best ${best}`}>{best}</em>}
            </button>
          );
        })}
      </div>
      <div className="rhythm-menu__foot">
        <Choice label="how busy" value={difficulty} options={LEVELS} onChange={chooseDifficulty} />
        <Go onClick={play} disabled={!buffer}>
          {broken ? "the music won’t start here" : buffer ? "play" : "tuning up…"}
        </Go>
        <Quiet onClick={() => setTuning(true)}>music feels late?</Quiet>
      </div>
      <Card open={tuning} title="find the beat" onClose={() => setTuning(false)}>
        <Tuner onDone={() => setTuning(false)} />
      </Card>
    </div>
  );

  const others = (toMenu) => <Quiet onClick={toMenu}>another song</Quiet>;
  return (
    <GameShell
      id="rhythm-tap"
      settings={settings}
      board={`${song.id}:${difficulty}`}
      localBest={Math.max(...SONGS.map((each) => songBest(each.id)))}
      canStart={!!buffer}
      beforeStart={() => setAudioSession("playback")}
      calmChoice={false}
      menu={menu}
      hud={HUD}
      createEngine={createEngine}
      scene={Scene}
      report={report}
      over={over}
      rules={
        <>
          <p>tap a pad as its shape drops into it. anywhere along its string counts.</p>
          <p>{audioSessionSupported() ? "the music plays even when your phone is on silent." : "no music? look at the silent switch on the side of your phone."}</p>
        </>
      }
      more={others}
      onFinish={onFinish}
    />
  );
}
