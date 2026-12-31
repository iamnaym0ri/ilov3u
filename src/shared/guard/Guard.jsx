import { Component } from "react";
import { characterMarkup, characterPlace } from "../logo/duo.js";
import { localStore } from "../../lib/deviceUser.js";
import { clearPersistedCache } from "../../lib/persist.js";
import { isMissingCode, mayRetry, reopening } from "./guard.js";
import "../logo/duo.css";
import "./Guard.css";

// One part that breaks takes only itself down, never the whole app (React takes everything away otherwise: a blank screen).
//
//   app    around everything: a page of its own with "open it again". Whatever has no guard of its own ends here, on purpose:
//          the lock (NativeApp.jsx), the sign-in, the account's gate and the tab bar. Without the lock, nothing may show.
//   page   one page of the app: a few words and "try again", with the tab bar still there
//   card   one card on a page: the same, small
//   row    one message in the chat (it may come from a newer app on the other phone)
//   quiet  what lies over the pages (the pet, the islands, a sheet): it steps aside, and `onBroke` closes what was open.
//          A warning may not go missing without a word: `instead` is what stands there then (nothing that can break itself)
//
// `at`: what it shows; when that changes, a broken part gets a fresh chance by itself.
export default class Guard extends Component {
  state = { broken: false, missing: false, at: this.props.at };

  static getDerivedStateFromError(error) {
    return { broken: true, missing: isMissingCode(error) };
  }

  static getDerivedStateFromProps({ at }, state) {
    if (at === state.at) return null;
    return mayRetry(state.broken, state.at, at) ? { at, broken: false, missing: false } : { at };
  }

  componentDidMount() {
    this.cover(this.state.broken);
  }
  componentDidUpdate() {
    this.cover(this.state.broken);
  }
  componentWillUnmount() {
    this.cover(false);
  }
  /** The whole app is behind its page: what stands outside React goes too, before anything is painted (Guard.css). */
  cover(on) {
    if (this.props.kind !== "app" || Boolean(this.covers) === on) return;
    this.covers = on;
    document.body.toggleAttribute("data-guarded", on);
  }

  componentDidCatch() {
    // (React itself writes what happened to the console.) Only the part's name here: an error's words may hold theirs.
    console.warn(`guard: ${this.props.name ?? this.props.kind} stepped aside`);
    this.props.onBroke?.();
  }

  again = () => (this.state.missing ? location.reload() : this.setState({ broken: false, missing: false }));

  open = async () => {
    const { to, dropCopy } = reopening(localStore);
    if (dropCopy) await clearPersistedCache();
    if (to) location.replace(to);
    else location.reload();
  };

  render() {
    const { kind, children, instead = null } = this.props;
    if (!this.state.broken) return children;
    if (kind === "app") {
      return (
        <main className="guard guard--app" role="alert">
          <Pair />
          <h1 className="guard__title">oh no, we tripped</h1>
          <p className="guard__note">something in the app went wobbly. everything you two keep is still here.</p>
          <button type="button" className="guard__button" onClick={this.open}>
            open it again
          </button>
        </main>
      );
    }
    if (kind === "page") {
      return (
        <div className="guard guard--page" role="alert">
          <Pair />
          <h2 className="guard__title">this page went wobbly</h2>
          <p className="guard__note">nothing is lost. give it another go?</p>
          <button type="button" className="guard__button" onClick={this.again}>
            try again
          </button>
        </div>
      );
    }
    if (kind === "card") {
      return (
        <div className="guard guard--card" role="alert">
          <span>this one went wobbly</span>
          <button type="button" className="guard__link" onClick={this.again}>
            try again
          </button>
        </div>
      );
    }
    if (kind === "row") return <p className="guard guard--row">this one can’t be shown here. an update may help</p>;
    return instead;
  }
}

/** The two from the logo, the "3" leaning on the "<": a little dizzy, but fine. */
function Pair() {
  return (
    <span className="guard__pair" aria-hidden="true">
      {["lt", "three"].map((who) => (
        <span key={who} className={`guard__one guard__one--${who}`} style={styleOf(characterPlace(who))} dangerouslySetInnerHTML={{ __html: characterMarkup(who) }} />
      ))}
    </span>
  );
}
const styleOf = (text) => Object.fromEntries(text.split(";").filter(Boolean).map((pair) => pair.split(":")));
