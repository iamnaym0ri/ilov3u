import { useEffect, useState } from "react";
import { useSetMood } from "../../lib/world.js";
import "./MoodCheckin.css";

// The website's little check-in (the app sets the feeling and the battery on the Us tab). Today's
// colour is gone (lists/110 fix 3): nothing picks one, and the day keeps the key it has (the stored
// field stays for older phones; shared/checkin.js), so no form of address per colour either.
export default function MoodCheckin({ data, onDone, onPreview }) {
  const save = useSetMood();
  const key = data.current?.key ?? data.choices[0]?.key ?? "";
  const [feeling, setFeeling] = useState(data.current?.feeling?.key ?? null);
  const [energy, setEnergy] = useState(data.current?.energy ?? 2);
  const emotion = data.feelings.find(item => item.key === feeling);
  const level = data.energyLevels[energy];
  useEffect(() => { onPreview?.({ feeling }); }, [feeling, onPreview]);
  const changeEnergy = value => { setEnergy(value); save.reset(); };
  return <form className="mood-checkin" onSubmit={event => { event.preventDefault(); if (key) save.mutate({ mood: key, feeling, energy }, { onSuccess: onDone }); }}>
    <p className="mood-checkin__hint">{data.labels.hint}</p>
    <fieldset disabled={save.isPending} className="mood-fields">
      <legend className="sr-only">Today’s little check-in</legend>
      <section className="mood-section mood-feelings">
        <h3><span aria-hidden="true">01</span> Your mood?</h3>
        <div className="feeling-options" role="group" aria-label="Your mood">
          {data.feelings.map(item => <button key={item.key} type="button" className="feeling-option" aria-label={`${item.label}: ${item.hint}`} aria-pressed={feeling === item.key} onClick={() => { setFeeling(item.key); save.reset(); }}>
            <span className="feeling-emoji" aria-hidden="true">{item.emoji}</span><strong>{item.label}</strong>
          </button>)}
        </div>
        <div className="feeling-aside"><p aria-live="polite">{emotion?.hint ?? "a bit of everything is allowed, too."}</p>{emotion && <button type="button" onClick={() => { setFeeling(null); save.reset(); }}>clear</button>}</div>
      </section>
      <section className="mood-section mood-energy" data-energy={energy}>
        <h3><span aria-hidden="true">02</span> The social battery</h3>
        <div className="energy-readout"><span key={energy} className="energy-face" aria-hidden="true">{level.face}</span><div><strong>{level.label}</strong><span className="energy-battery" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i} data-lit={i <= energy} />)}</span></div></div>
        <input type="range" min="0" max="4" step="1" value={energy} aria-label="Your energy" aria-valuetext={`${level.label}. ${level.comment}`} style={{ "--charge": `${energy * 25}%` }} onChange={event => changeEnergy(Number(event.target.value))} />
        <div className="energy-endpoints"><button type="button" onClick={() => changeEnergy(0)}>low battery</button><span>drag to charge ↔</span><button type="button" onClick={() => changeEnergy(4)}>full yap</button></div>
        <p className="energy-comment" aria-live="polite">“{level.comment}”</p>
      </section>
    </fieldset>
    <footer className="mood-save">
      <p>{emotion?.response ?? "a bit of everything is allowed, too ♡"}{data.labels.kept && <small className="mood-save__kept">{data.labels.kept}</small>}</p>
      {save.error && <p className="mood-error" role="alert">{save.error.message} Your previous choice is still kept.</p>}
      <button type="submit" className="button-plum" disabled={!key || save.isPending}>{save.isPending ? "Keeping today’s feeling…" : "Keep today’s feeling ♡"}</button>
    </footer>
  </form>;
}
