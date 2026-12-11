import "./WorldWelcome.css";

// The greeting and name at the top of the public page. `intro={false}` keeps just those two, for
// pages that write their own line below.
export default function WorldWelcome({ name = "you", id = "home-title", intro = true }) {
  return <>
    <p className="handwritten world-welcome__greeting">there you are, lovely.</p>
    <h1 id={id} className="world-welcome__name">{name}</h1>
    {intro && <p className="home-welcome__line world-welcome__line">A little world <em>made of small things worth keeping <span className="welcome-emoticon" aria-label="sending love">(˘ ³˘)♡</span></em></p>}
    {intro && <p className="home-welcome__description world-welcome__description">A song on repeat, a page to doodle on, a few little games.<br className="desktop-break"/> Stay for a while. ♡</p>}
  </>;
}
