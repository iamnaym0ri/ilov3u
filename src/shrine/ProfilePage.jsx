import { useEffect, useRef, useState } from "react";
import { useNames } from "../lib/account.js";
import { flushShrineNotices, useShrine, useShrineActions } from "../lib/shrine.js";
import { canShareImage, shareAsImage } from "../lib/shareImage.js";
import { Star } from "../shared/WorldPrimitives.jsx";
import { Bow, MotionToggle } from "../shared/play/PlayfulWorld.jsx";
import GlanceCard from "../world/home/GlanceCard.jsx";
import { ProfileBio } from "./PublicStatus.jsx";
import { HeroFrame, Notices, ShrineAnimation, ShrineBoard, ShrineMusic } from "./ShrineParts.jsx";
import Decorate from "./Decorate.jsx";
import "../world/home/home.css";
import "./ProfilePage.css";
import "./shrine.css";

// The shrine (phase 5b): the app's home page, the same on both phones, decorated by the two of
// them for each other. Top to bottom: their names, the hero photo in its frame, their song, the
// bio, what changed lately (with reactions), what's new in the rest of the app, and the pinboard.
// The look (background, font, colour, animation) is whoever set it last. Every part is a sealed
// item in the space (src/lib/shrine.js); each change sends the other a notice.
//
// The source app's public page (partner A's profile for visitors on `/`, with a view counter) was
// this file. Its parts stay in this folder; a public copy waits for phase 11, so nothing here
// reaches a public route, and the page reads only the space's own items through the core.

const SEEN = "ilov3u:shrine-seen";
const seenAt = () => Number(localStorage.getItem(SEEN)) || 0;

export default function ProfilePage() {
  const names = useNames();
  const query = useShrine();
  const { shrine, counts, available } = query;
  const actions = useShrineActions();
  const [tab, setTab] = useState(null);
  const [shareNote, setShareNote] = useState(null);
  const card = useRef(null);
  const me = names.myName ?? "you";
  const both = `${me} & ${names.partner}`;
  // Their new notices are "new" in what's new until this page has been open a moment.
  const [since] = useState(seenAt);
  useEffect(() => {
    document.title = "our shrine ♡";
    // Leaving the shrine ends the decorating session: the partner hears of it now.
    return () => {
      flushShrineNotices();
    };
  }, []);
  useEffect(() => {
    if (!shrine.notices.length) return undefined;
    const timer = setTimeout(() => localStorage.setItem(SEEN, String(Date.now())), 2_500);
    return () => clearTimeout(timer);
  }, [shrine.notices.length]);
  const fresh = shrine.notices.filter((notice) => !notice.mine && notice.at > since);

  const share = async () => {
    setShareNote(null);
    try {
      await shareAsImage(card.current, { title: `${both} ♡` });
    } catch {
      setShareNote("That picture didn’t share. Try again?");
    }
  };

  if (!available) {
    return (
      <div className="app-section app-section--home home shrine" data-bg="lilac">
        <div className="app-section__body home__body">
          <section className="shrine-away" aria-labelledby="shrine-away-title">
            <h1 id="shrine-away-title">your shrine lives on your phones ♡</h1>
            <p>It’s sealed between the two of you, so it opens in the ilov3u app.</p>
          </section>
          <GlanceCard />
        </div>
      </div>
    );
  }

  return (
    // data-opening-wait: the app's opening animation stays up until the shrine has its items (capped).
    <div
      className="app-section app-section--home home shrine"
      data-opening-wait={query.isPending || undefined}
      data-bg={shrine.look.background}
      data-font={shrine.look.font}
      data-colour={shrine.look.colour}
    >
      <ShrineAnimation animation={shrine.look.animation} />
      <div className="app-section__body home__body">
        <div className="shrine__card" ref={card}>
          <header className="shrine__names" data-companion-ok>
            <span className="micro-label">OUR LITTLE SHRINE ✧</span>
            <h1>
              <span>{me}</span>
              <span className="shrine__amp" aria-hidden="true">
                ♡
              </span>
              <span className="sr-only"> and </span>
              <span>{names.partner}</span>
            </h1>
          </header>
          <div className="shrine__hero">
            <Bow className="shrine__bow" />
            <HeroFrame hero={shrine.hero} names={both} onSwap={() => setTab("hero")} />
            <Star className="shrine__star" />
          </div>
          <ShrineMusic songs={shrine.songs} onAdd={() => setTab("song")} />
          {shrine.bio?.lines?.length ? (
            // Read as its words, then what a tap does.
            <button type="button" className="shrine__bio" onClick={() => setTab("bio")}>
              <ProfileBio lines={shrine.bio.lines} inline />
              <span className="sr-only"> · change the bio</span>
            </button>
          ) : (
            <button type="button" className="shrine__bio shrine__bio--empty" onClick={() => setTab("bio")}>
              write a few lines about the two of you ♡
            </button>
          )}
        </div>
        <div className="shrine__tools">
          <button type="button" className="button-plum" onClick={() => setTab("hero")}>
            decorate ♡
          </button>
          {canShareImage() && (
            <button type="button" className="quiet-button" onClick={share} aria-label="Share the shrine as a picture">
              share a picture
            </button>
          )}
          <MotionToggle />
        </div>
        {shareNote && (
          <p className="shrine__note" role="alert">
            {shareNote}
          </p>
        )}
        <Notices notices={shrine.notices} partnerName={names.partner} onReact={actions.react} />
        <GlanceCard shrine={fresh} />
        <ShrineBoard
          pins={shrine.pins}
          partnerName={names.partner}
          onReact={actions.react}
          onComment={actions.comment}
          onUncomment={actions.uncomment}
          onRemove={actions.removePin}
          onAdd={() => setTab("pins")}
        />
        {query.isError && (
          <button type="button" className="quiet-button profile-retry" onClick={() => query.refetch()}>
            The shrine couldn’t open · try again
          </button>
        )}
      </div>
      {tab && <Decorate tab={tab} setTab={setTab} shrine={shrine} counts={counts} actions={actions} onClose={() => setTab(null)} />}
    </div>
  );
}
