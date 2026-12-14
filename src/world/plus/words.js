// The plus paywall's and welcome's words (lists/83): the intro design's prototype (prototype/js/pages.js),
// as they are. The plans' prices are never here: they come from the store (shared/plus.js planCards).
// Loaded only behind PLUS_ON (PlusHost.jsx).
export const PAYWALL = {
  title: 'ilov3u plus',                 // the subscription's name (Apple: it must be shown). The logo lockup reads it, with an aria-label.
  headline: 'say it bigger, [together] &lt;3',   // "<3" typed as plain text in ruby (not the logo mark); VoiceOver skips it
  text: 'calm',
  mark: 'swash',                         // a soft marker stroke in the app's pink under "together" (not the boxy band)
  both: 'one of you pays. you both get plus.',
  // what plus adds: each row has a tiny illustration that plays once as the row arrives (scenes.js ROW_ART).
  // These six rows, in this order, are also the welcome's six slides and its summary card
  rows: [
    // [brackets] = the word the eye lands on (weight 800, same ink): free has one "i love you" a day, plus has no limit
    { art: 'signal', text: '[unlimited] i love yous, kisses and every signal, plus ones you design', short: '[unlimited] i love yous, every signal' },
    { art: 'notif', text: 'answer with any signal, right from the notification', short: 'answer from the notification' },
    { art: 'widget', text: 'every signal on your widgets, in your own photos and themes', short: 'your widgets, your photos' },
    { art: 'look', text: 'every chat look, with your own photos', short: 'every chat look' },
    { art: 'frame', text: 'every shrine frame, pin and decoration', short: 'every shrine decoration' },
    { art: 'box', text: '20 GB for photos and videos', short: '20 GB of memories' },
  ],
  listLabel: 'and',                      // sits in the middle of the divider over the rows: ——— and ———
  timeline: (p) => [
    { glyph: 'spark', when: 'today', what: 'plus for you both', now: true },
    { glyph: 'bell', when: 'day 5', what: 'we remind you' },
    { glyph: 'heart', when: 'day 7', what: p.price + ' ' + p.unit },
  ],
  cta: 'Join ilov3u plus',                // plain text (the capital J is the owner's exception), then the real <3 mark at the end (alt="")
  free: 'or continue with free',          // a quiet text link under "Join ilov3u plus" (muted ink, 44 pt tall)
  fine: (p, trial) => trial
    ? p.trialDays + ' days free, then ' + p.price + ' ' + p.unit + ', renewing automatically. cancel at least 24 hours before the trial ends to avoid being charged, in your Apple ID settings. one subscription covers you both.'
    : p.price + ' ' + p.unit + ', charged today. renews automatically until you cancel, at least 24 hours before the period ends, in your Apple ID settings. one subscription covers you both.',
  links: ['terms', 'privacy', 'restore purchases'],
};

/* Welcome to plus: a short slideshow after Apple confirms the purchase (or a restore).
   The opening is a moment (the logo, confetti, the words); then four slides show what is now theirs,
   live, each with a small "try it"; the last one's "let's go" goes straight into the app. */
export const WELCOME = {
  open: {
    // three lines, then the "ilov3u plus" lockup lands as the payoff. The capital A is the owner's one exception to lowercase.
    lines: ['A warm welcome for you and your', 'other half', 'toooo'],
    keyword: 'A warm welcome for you and your other half to',   // what VoiceOver reads, followed by "ilov3u plus"
    // the line under the logo. First launch (not paired yet): it says when their person gets it. Bought from inside the app
    // (already paired): `subPaired`. Neither says "plus" again: the logo right above it just did.
    sub: 'it’s on for you now, and for your person\nthe moment you pair.',   // broken where you would pause: long over short
    subPaired: 'it’s on for both of you, right now.',
    cta: 'see what’s yours',
    a11y: 'The ilov3u heart arrives big, with confetti: ruby hearts, satin ribbon curls, gold flecks and little paper hearts. The words "other half" are written in ruby with a soft glow behind them, and a little heart pops out beside them with two tiny stars. Then the ilov3u plus logo forms round the heart, with plus in gold, and a soft light passes over it.',
  },
  restore: {
    keyword: 'welcome back to',
    sub: 'everything’s back on, for both of you.',
    cta: 'let’s go',
  },
  // one slide per paywall row, same order, same words (the row's text is the big line), then the summary card
  slides: [
    {
      id: 'w-signals', scene: 'wSignals',
      eyebrow: { glyph: 'heart', text: 'yours now · signals' },
      keyword: '[unlimited] i love yous, kisses and every signal, plus ones you design', text: 'pop', mark: 'band',
      chips: [{ glyph: 'heart', text: 'i love you, kiss, miss you' }, { glyph: 'check', text: 'as often as you like' }],
      a11y: 'The big ruby heart beats twice and a little plus sparkles. Below, your signals: i love you, kiss, miss you and your own, boba?. Tap one and it is sent to mochi.',
    },
    {
      id: 'w-notif', scene: 'wNotif',
      eyebrow: { glyph: 'bell', text: 'yours now · notifications' },
      keyword: 'answer with any signal, right from [the notification]', text: 'ink', mark: 'line',
      chips: [{ glyph: 'kiss', text: 'i love you, kiss or miss you' }, { glyph: 'lock', text: 'no need to open the app' }],
      a11y: 'A notification card and a heart pops out of it. Below, on your lock screen: mochi is thinking of you. You press and hold it, and answer with a kiss, right there. Tap an answer to send it.',
    },
    {
      id: 'w-widgets', scene: 'wWidgets',
      eyebrow: { glyph: 'widget', text: 'yours now · widgets' },
      keyword: 'every signal on your widgets, in your own [photos and themes]', text: 'sticker', mark: 'band',
      chips: [{ glyph: 'frame', text: 'your photo behind it' }, { glyph: 'heart', text: 'every signal, one tap' }],
      a11y: 'A widget whose photo swaps and whose heart button presses. Below, mochi\'s widget: you pick the picnic photo and a lilac theme, then press its heart. Tap a photo or a theme to change it.',
    },
    {
      id: 'w-looks', scene: 'wLooks',
      eyebrow: { glyph: 'palette', text: 'yours now · chat looks' },
      keyword: 'every chat look, with [your own photos]', text: 'type', mark: 'band',
      chips: [{ glyph: 'palette', text: 'every colour and bubble' }, { glyph: 'chat', text: 'fonts for you two' }],
      a11y: 'A chat bubble flips through looks. Below, your chat with mochi: the look changes from blush to lilac to sky, your bubble follows, and your picnic photo becomes the wallpaper. Tap a colour or the wallpaper switch.',
    },
    {
      id: 'w-shrine', scene: 'wShrine',
      eyebrow: { glyph: 'frame', text: 'yours now · the shrine' },
      keyword: 'every shrine frame, [pin and decoration]', text: 'sticker', mark: 'band',
      chips: [{ glyph: 'frame', text: 'crochet, satin, paper frames' }, { glyph: 'spark', text: 'a photo carousel' }],
      a11y: 'A little polaroid gets a satin bow. Below, mochi\'s portrait tries on frames: paper, crochet, then satin with a bow, and its photos slide like a carousel. Tap the portrait to change its frame.',
    },
    {
      id: 'w-memories', scene: 'wMemories',
      eyebrow: { glyph: 'cloud', text: 'yours now · memories' },
      keyword: '[20 GB] for photos and videos', text: 'mask', mark: 'line',
      chips: [{ glyph: 'lock', text: 'kept private, end-to-end' }, { glyph: 'heart', text: 'shared by you both' }],
      a11y: 'A keepsake box with a satin ribbon opens and two polaroids and a film strip tuck in. Below, your memories: 0.8 of 20 GB, private and end-to-end, and a plus badge for you and for your person.',
    },
    {
      id: 'w-all', scene: 'wSummary',
      eyebrow: { glyph: 'check', text: 'all set' },
      keyword: 'now go [say it bigger]', text: 'pop', mark: 'band',
      chips: [{ glyph: 'bell', text: 'manage plus any time in settings' }],
      a11y: 'A summary card: ilov3u plus, everything’s unlocked for you both, bun and mochi. Each of the six is ticked: every signal and your own, answering from the notification, your widgets and photos, every chat look, every shrine decoration, and 20 GB of memories.',
    },
  ],
  cta: 'next',
  last: 'let’s go',
  // where "let’s go" lands (PROPOSAL.md §7): first launch -> sign in -> pair -> the shrine with the frame tray open;
  // bought from inside the app -> back to the plus thing they tapped, now unlocked (else the shrine).
};
